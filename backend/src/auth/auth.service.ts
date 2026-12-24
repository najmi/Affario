import { Buffer } from 'buffer';
import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { AbuseProtectionService } from '../abuse-protection/abuse-protection.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuthPrincipal, PrincipalType } from '../common/types/auth-principal';

interface LoginContext {
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
}

interface JwtPayload {
  sub: string;
  typ: PrincipalType;
  role: string;
  permissions: string[];
  sid: string;
  exp: number;
}

interface RefreshTokenPayload {
  sub: string;
  typ: PrincipalType;
  sid: string;
  exp: number;
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
}

const ACCESS_TOKEN_TTL_SECONDS = 2 * 60 * 60;
// Reusing a refresh token this soon after it was used is treated as the same
// client racing itself, not as a stolen copy.
const REFRESH_REUSE_GRACE_MS = 10_000;
const DAY_MS = 1000 * 60 * 60 * 24;
/**
 * Refresh-token lifetime, renewed on every refresh (so it's an inactivity
 * limit). App users stay signed in on their phone; panel sessions, which can
 * change offers or review content, expire after two idle weeks.
 */
const REFRESH_TOKEN_TTL_MS: Record<PrincipalType, number> = {
  user: 90 * DAY_MS,
  merchant: 14 * DAY_MS,
  admin: 14 * DAY_MS,
};

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: string,
  keylen: number,
) => Promise<Buffer>;

/**
 * Hash checked when the identifier matches no account, so a wrong email
 * takes as long as a wrong password and doesn't reveal which emails exist.
 */
const DUMMY_PASSWORD_HASH = `scrypt:${randomBytes(16).toString('hex')}:${randomBytes(64).toString('hex')}`;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly abuseProtection: AbuseProtectionService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async login(identifier: string, password: string, context: LoginContext): Promise<LoginResult> {
    await this.abuseProtection.assertLoginAllowed(identifier, context.ipAddress);

    const admin = await this.prisma.adminUser.findUnique({ where: { email: identifier } });
    if (admin) {
      return this.loginAdmin(admin.id, password, context, identifier);
    }

    const merchant = await this.prisma.merchantUser.findFirst({
      where: {
        OR: [{ email: identifier }, { phone: identifier }],
      },
    });

    if (merchant) {
      return this.loginMerchant(merchant.id, password, context, identifier);
    }

    await this.verifyPassword(password, DUMMY_PASSWORD_HASH);
    return this.handleFailedLogin(identifier, context);
  }

  async refresh(
    refreshToken: string,
    context: LoginContext,
    auditAction = 'refresh_token_rotated',
    expectedPrincipalType?: PrincipalType,
  ): Promise<LoginResult> {
    const payload = this.verifyRefreshToken(refreshToken);
    const refreshTokenHash = this.hashToken(refreshToken);
    const existing = await this.prisma.userSession.findUnique({
      where: {
        id: payload.sid,
      },
    });

    if (
      existing &&
      existing.revokedAt &&
      existing.principalId === payload.sub &&
      existing.principalType === payload.typ &&
      this.safeCompare(existing.refreshTokenHash, refreshTokenHash)
    ) {
      // A genuine but already-used refresh token. Within a few seconds this is
      // usually the same client sending parallel requests; refuse it quietly.
      // Later, it means someone else holds a copy: sign out every session that
      // was refreshed from it, so whoever rotated first is signed out too.
      if (Date.now() - existing.revokedAt.getTime() > REFRESH_REUSE_GRACE_MS) {
        await this.revokeRotatedSessions(existing.id);
      }
      await this.abuseProtection.recordSuspiciousRefresh(context.requestId);
      throw new UnauthorizedException();
    }

    if (
      !existing ||
      (expectedPrincipalType && existing.principalType !== expectedPrincipalType) ||
      existing.principalId !== payload.sub ||
      existing.principalType !== payload.typ ||
      existing.revokedAt ||
      existing.refreshTokenExpiresAt <= new Date() ||
      !this.safeCompare(existing.refreshTokenHash, refreshTokenHash)
    ) {
      await this.abuseProtection.recordSuspiciousRefresh(context.requestId);
      throw new UnauthorizedException();
    }

    const principal = await this.loadPrincipal(existing.principalType as PrincipalType, existing.principalId);
    if (!principal) {
      throw new UnauthorizedException();
    }

    // Only one request may use a refresh token. The conditional update makes
    // concurrent refreshes with the same token race for a single row, so a
    // copied token cannot be turned into several sessions.
    const revoked = await this.prisma.userSession.updateMany({
      where: { id: existing.id, revokedAt: null, refreshTokenHash },
      data: { revokedAt: new Date() },
    });
    if (revoked.count !== 1) {
      await this.abuseProtection.recordSuspiciousRefresh(context.requestId);
      throw new UnauthorizedException();
    }

    const session = await this.createSession(principal, context, existing.id);
    await this.auditLogs.recordAuthEvent({
      action: auditAction,
      principal,
      requestId: context.requestId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });

    return {
      accessToken: this.signAccessToken(principal, session.id),
      refreshToken: session.refreshToken,
    };
  }

  async logout(
    user: AuthPrincipal,
    context: LoginContext,
    auditAction = 'logout',
  ): Promise<void> {
    if (user.sessionId) {
      await this.prisma.userSession.updateMany({
        where: {
          id: user.sessionId,
          principalId: user.id,
          principalType: user.type,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
    }

    await this.auditLogs.recordAuthEvent({
      action: auditAction,
      principal: user,
      requestId: context.requestId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });
  }

  async verifyAccessToken(token: string): Promise<AuthPrincipal> {
    const payload = this.verifyJwt(token);
    const session = await this.prisma.userSession.findFirst({
      where: {
        id: payload.sid,
        principalId: payload.sub,
        principalType: payload.typ,
        revokedAt: null,
      },
    });

    if (!session) {
      throw new UnauthorizedException();
    }

    const principal = await this.loadPrincipal(payload.typ, payload.sub);
    if (!principal) {
      throw new UnauthorizedException();
    }

    return { ...principal, sessionId: session.id };
  }

  async toSafeUser(user: AuthPrincipal) {
    return {
      id: user.id,
      type: user.type,
      email: user.email,
      phone: user.phone,
      name: user.name,
      role: user.role,
      permissions: user.permissions,
    };
  }

  async createUserTokens(userId: string, context: LoginContext): Promise<LoginResult> {
    const principal = await this.loadPrincipal('user', userId);
    if (!principal) {
      throw new UnauthorizedException();
    }
    const session = await this.createSession(principal, context);
    return {
      accessToken: this.signAccessToken(principal, session.id),
      refreshToken: session.refreshToken,
    };
  }

  private async loginAdmin(
    adminId: string,
    password: string,
    context: LoginContext,
    identifier: string,
  ): Promise<LoginResult> {
    const admin = await this.prisma.adminUser.findUniqueOrThrow({ where: { id: adminId } });
    // Hash first, then check status: a disabled account takes as long as a wrong password.
    const passwordMatches = await this.verifyPassword(password, admin.passwordHash);
    if (!passwordMatches || admin.status !== 'active') {
      await this.handleFailedLogin(identifier, context);
    }

    const principal = await this.loadPrincipal('admin', admin.id);
    if (!principal) {
      throw new UnauthorizedException();
    }

    await this.prisma.adminUser.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    return this.finishSuccessfulLogin(principal, context, identifier);
  }

  private async loginMerchant(
    merchantId: string,
    password: string,
    context: LoginContext,
    identifier: string,
  ): Promise<LoginResult> {
    const merchant = await this.prisma.merchantUser.findUniqueOrThrow({ where: { id: merchantId } });
    const passwordMatches = await this.verifyPassword(password, merchant.passwordHash);
    if (!passwordMatches || merchant.status !== 'active') {
      await this.handleFailedLogin(identifier, context);
    }

    const principal = await this.loadPrincipal('merchant', merchant.id);
    if (!principal) {
      throw new UnauthorizedException();
    }

    await this.prisma.merchantUser.update({
      where: { id: merchant.id },
      data: { lastLoginAt: new Date() },
    });

    return this.finishSuccessfulLogin(principal, context, identifier);
  }

  private async finishSuccessfulLogin(
    principal: AuthPrincipal,
    context: LoginContext,
    identifier: string,
  ): Promise<LoginResult> {
    await this.abuseProtection.recordSuccessfulLogin(identifier, context.ipAddress);
    const session = await this.createSession(principal, context);
    await this.auditLogs.recordAuthEvent({
      action: 'login_success',
      principal,
      requestId: context.requestId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });

    return {
      accessToken: this.signAccessToken(principal, session.id),
      refreshToken: session.refreshToken,
    };
  }

  private async handleFailedLogin(identifier: string, context: LoginContext): Promise<never> {
    await this.abuseProtection.recordFailedLogin(identifier, context.ipAddress);
    await this.auditLogs.recordAuthEvent({
      action: 'login_failed',
      principal: null,
      requestId: context.requestId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });
    throw new UnauthorizedException();
  }

  private async loadPrincipal(type: PrincipalType, id: string): Promise<AuthPrincipal | null> {
    if (type === 'admin') {
      const admin = await this.prisma.adminUser.findUnique({ where: { id } });
      if (!admin || admin.status !== 'active') {
        return null;
      }

      const role = await this.prisma.role.findUnique({ where: { id: admin.roleId } });
      if (!role || role.status !== 'active') {
        return null;
      }

      return {
        id: admin.id,
        type: 'admin',
        email: admin.email,
        name: admin.name,
        role: role.name,
        permissions: await this.loadPermissions(role.id),
      };
    }

    if (type === 'merchant') {
      const merchant = await this.prisma.merchantUser.findUnique({ where: { id } });
      if (!merchant || merchant.status !== 'active') {
        return null;
      }

      const assignment = await this.prisma.merchantUserStore.findFirst({
        where: {
          merchantUserId: merchant.id,
          status: 'active',
        },
        orderBy: { createdAt: 'asc' },
      });
      const roleName = assignment?.role === 'staff' ? 'merchant_staff' : 'merchant_owner';
      const role = await this.prisma.role.findUnique({ where: { name: roleName } });
      return {
        id: merchant.id,
        type: 'merchant',
        email: merchant.email,
        phone: merchant.phone,
        name: merchant.name,
        role: role?.name ?? roleName,
        permissions: role ? await this.loadPermissions(role.id) : [],
      };
    }

    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user || user.status !== 'active') {
      return null;
    }

    const role = await this.prisma.role.findUnique({ where: { name: 'user' } });
    return {
      id: user.id,
      type: 'user',
      phone: user.phone,
      name: user.name,
      role: role?.name ?? 'user',
      permissions: role ? await this.loadPermissions(role.id) : [],
    };
  }

  private async loadPermissions(roleId: string): Promise<string[]> {
    const rolePermissions = await this.prisma.rolePermission.findMany({
      where: { roleId },
    });
    const permissions = await this.prisma.permission.findMany({
      where: {
        id: { in: rolePermissions.map((rolePermission) => rolePermission.permissionId) },
      },
    });

    return permissions.map((permission) => permission.key);
  }

  /** Revokes every live session refreshed, directly or not, from this one. */
  private async revokeRotatedSessions(sessionId: string): Promise<void> {
    let parents = [sessionId];
    for (let depth = 0; parents.length && depth < 100; depth += 1) {
      const children = await this.prisma.userSession.findMany({
        where: { rotatedFromSessionId: { in: parents } },
        select: { id: true },
      });
      parents = children.map((child) => child.id);
      if (parents.length) {
        await this.prisma.userSession.updateMany({
          where: { id: { in: parents }, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
    }
  }

  private async createSession(
    principal: AuthPrincipal,
    context: LoginContext,
    rotatedFromSessionId?: string,
  ): Promise<{ id: string; refreshToken: string }> {
    const refreshTokenExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS[principal.type]);
    const session = await this.prisma.userSession.create({
      data: {
        principalType: principal.type,
        principalId: principal.id,
        refreshTokenHash: 'pending',
        refreshTokenExpiresAt,
        rotatedFromSessionId,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
      },
    });
    const refreshToken = this.signRefreshToken(principal, session.id, refreshTokenExpiresAt);
    await this.prisma.userSession.update({
      where: { id: session.id },
      data: { refreshTokenHash: this.hashToken(refreshToken) },
    });

    return { id: session.id, refreshToken };
  }

  private signAccessToken(principal: AuthPrincipal, sessionId: string): string {
    const payload: JwtPayload = {
      sub: principal.id,
      typ: principal.type,
      role: principal.role,
      permissions: principal.permissions,
      sid: sessionId,
      exp: Math.floor(Date.now() / 1000) + ACCESS_TOKEN_TTL_SECONDS,
    };

    return this.signJwt(payload);
  }

  private signJwt(payload: JwtPayload): string {
    const encodedHeader = this.base64UrlJson({ alg: 'HS256', typ: 'JWT' });
    const encodedPayload = this.base64UrlJson(payload);
    const signature = this.sign(`${encodedHeader}.${encodedPayload}`, this.jwtAccessSecret());
    return `${encodedHeader}.${encodedPayload}.${signature}`;
  }

  private verifyJwt(token: string): JwtPayload {
    return this.verifySignedToken<JwtPayload>(token, this.jwtAccessSecret());
  }

  private signRefreshToken(
    principal: AuthPrincipal,
    sessionId: string,
    refreshTokenExpiresAt: Date,
  ): string {
    const payload: RefreshTokenPayload = {
      sub: principal.id,
      typ: principal.type,
      sid: sessionId,
      exp: Math.floor(refreshTokenExpiresAt.getTime() / 1000),
    };
    const encodedHeader = this.base64UrlJson({ alg: 'HS256', typ: 'JWT' });
    const encodedPayload = this.base64UrlJson(payload);
    const signature = this.sign(`${encodedHeader}.${encodedPayload}`, this.jwtRefreshSecret());
    return `${encodedHeader}.${encodedPayload}.${signature}`;
  }

  private verifyRefreshToken(token: string): RefreshTokenPayload {
    return this.verifySignedToken<RefreshTokenPayload>(token, this.jwtRefreshSecret());
  }

  private verifySignedToken<T extends { exp: number }>(token: string, secret: string): T {
    const [header, payload, signature] = token.split('.');
    if (!header || !payload || !signature) {
      throw new UnauthorizedException();
    }

    const expected = this.sign(`${header}.${payload}`, secret);
    if (!this.safeCompare(signature, expected)) {
      throw new UnauthorizedException();
    }

    let parsed: T;
    try {
      parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as T;
    } catch {
      throw new UnauthorizedException();
    }
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException();
    }

    return parsed;
  }

  /** Async so a login never blocks the event loop while hashing. */
  private async verifyPassword(password: string, storedHash: string): Promise<boolean> {
    const [algorithm, salt, hash] = storedHash.split(':');
    if (algorithm !== 'scrypt' || !salt || !hash) {
      return false;
    }

    const expected = Buffer.from(hash, 'hex');
    const candidate = await scryptAsync(password, salt, 64);
    return expected.length === candidate.length && timingSafeEqual(candidate, expected);
  }

  private hashToken(token: string): string {
    return createHmac('sha256', this.jwtRefreshSecret()).update(token).digest('hex');
  }

  private base64UrlJson(value: unknown): string {
    return Buffer.from(JSON.stringify(value)).toString('base64url');
  }

  private sign(value: string, secret: string): string {
    return createHmac('sha256', secret).update(value).digest('base64url');
  }

  private safeCompare(left: string, right: string): boolean {
    const leftBuffer = Buffer.from(left);
    const rightBuffer = Buffer.from(right);
    return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
  }

  private jwtAccessSecret(): string {
    return this.config.get<string>('security.jwtAccessSecret') ?? 'local_dev_access_secret';
  }

  private jwtRefreshSecret(): string {
    return this.config.get<string>('security.jwtRefreshSecret') ?? 'local_dev_refresh_secret';
  }
}
