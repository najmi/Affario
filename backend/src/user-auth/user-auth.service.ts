import { Buffer } from 'buffer';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import {
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AbuseProtectionService } from '../abuse-protection/abuse-protection.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuthService, LoginResult } from '../auth/auth.service';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PrismaService } from '../database/prisma.service';
import { allowsDevelopmentOtp } from '../config/production-security';
import { OtpChannel, OtpReason, otpChannels } from './dto/user-auth.dto';
import { OtpProviderService } from './otp-provider.service';

interface RequestContext {
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
}

const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_PHONE_HOURLY_LIMIT = 3;
const OTP_PHONE_DAILY_LIMIT = 5;
const OTP_GLOBAL_DAILY_LIMIT = 3000;
const DEFAULT_OTP_CHANNEL: OtpChannel = 'whatsapp';
const DEFAULT_OTP_REASON: OtpReason = 'profile';

@Injectable()
export class UserAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly auth: AuthService,
    private readonly abuse: AbuseProtectionService,
    private readonly auditLogs: AuditLogsService,
    private readonly otpProvider: OtpProviderService,
  ) {}

  async requestOtp(
    phoneInput: string,
    context: RequestContext,
    reason: OtpReason = DEFAULT_OTP_REASON,
    preferredChannel?: OtpChannel,
  ) {
    const phone = this.normalizePhone(phoneInput);
    const primaryChannel = preferredChannel ?? this.defaultOtpChannel();
    await this.assertOtpDatabaseGuardrails(phone);
    await this.abuse.assertOtpRequestAllowed(phone, context.ipAddress, this.otpIpHourlyLimit());
    await this.abuse.assertGlobalOtpDailyLimit(this.otpGlobalDailyLimit());

    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    // If WhatsApp delivery fails (number not on WhatsApp, provider outage),
    // the same code is tried once by the fallback channel before giving up.
    // Old codes are cancelled only after a send succeeds, so a failed request
    // never voids a code the user already received.
    const channels = [primaryChannel];
    const fallback = this.fallbackOtpChannel();
    if (fallback && fallback !== primaryChannel) channels.push(fallback);
    let channel = primaryChannel;
    let providerResult: Awaited<ReturnType<OtpProviderService['sendOtp']>> | undefined;
    for (const candidate of channels) {
      try {
        const result = await this.otpProvider.sendOtp({
          phone,
          code,
          channel: candidate,
          reason,
          requestId: context.requestId,
        });
        if (result.status === 'sent' || (this.isDevelopment() && result.status === 'mocked')) {
          channel = candidate;
          providerResult = result;
          break;
        }
      } catch {
        // try the next channel
      }
      await this.auditOtpRequested(phone, candidate, reason, 'failed', context);
    }
    if (!providerResult) {
      throw new ServiceUnavailableException('OTP delivery is currently unavailable.');
    }
    await this.prisma.userOtpChallenge.updateMany({
      where: { phone, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    const challenge = await this.prisma.userOtpChallenge.create({
      data: {
        phone,
        codeHash: this.hashOtp(phone, code),
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
        ipAddress: context.ipAddress,
        channel,
        reason,
        providerStatus: providerResult.status,
        providerMessageId: providerResult.providerMessageId,
        providerErrorCode: providerResult.providerErrorCode,
      },
    });
    await this.auditOtpRequested(phone, channel, reason, providerResult.status, context);
    return {
      challengeId: challenge.id,
      expiresInSeconds: OTP_TTL_MS / 1000,
      channel,
      reason,
      providerStatus: providerResult.status,
      ...(this.isDevelopment() ? { developmentOtp: code } : {}),
    };
  }

  async verifyOtp(
    phoneInput: string,
    code: string,
    context: RequestContext,
  ): Promise<LoginResult> {
    const phone = this.normalizePhone(phoneInput);
    const challenge = await this.prisma.userOtpChallenge.findFirst({
      where: { phone, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    const valid =
      challenge &&
      challenge.expiresAt > new Date() &&
      challenge.attempts < challenge.maxAttempts &&
      this.safeCompare(challenge.codeHash, this.hashOtp(phone, code));
    if (!valid) {
      if (challenge) {
        await this.prisma.userOtpChallenge.update({
          where: { id: challenge.id },
          data: { attempts: { increment: 1 } },
        });
      }
      await this.audit('user_otp_failed', null, context);
      throw new UnauthorizedException();
    }

    const consumedAt = new Date();
    const claimed = await this.prisma.userOtpChallenge.updateMany({
      where: {
        id: challenge.id,
        consumedAt: null,
        expiresAt: { gt: consumedAt },
        attempts: { lt: challenge.maxAttempts },
      },
      data: { consumedAt },
    });
    if (claimed.count !== 1) {
      await this.audit('user_otp_failed', null, context);
      throw new UnauthorizedException();
    }
    // A suspended or deleted account stays that way: proving phone ownership
    // must never re-activate it. The response matches any other failed
    // verification, so it doesn't reveal the account's state.
    const existing = await this.prisma.user.findUnique({ where: { phone } });
    if (existing && existing.status !== 'active') {
      await this.audit('user_login_blocked', null, context);
      throw new UnauthorizedException();
    }
    const user = await this.prisma.user.upsert({
      where: { phone },
      update: { phoneVerifiedAt: new Date() },
      create: { phone, phoneVerifiedAt: new Date(), status: 'active' },
    });
    const principal = await this.principal(user.id);
    await this.audit('user_otp_verified', principal, context);
    await this.audit('user_login_success', principal, context);
    return this.auth.createUserTokens(user.id, context);
  }

  refresh(refreshToken: string, context: RequestContext): Promise<LoginResult> {
    return this.auth.refresh(
      refreshToken,
      context,
      'user_refresh_token_rotated',
      'user',
    );
  }

  async logout(user: AuthPrincipal, context: RequestContext): Promise<void> {
    this.assertUser(user);
    await this.auth.logout(user, context, 'user_logout');
  }

  async me(user: AuthPrincipal) {
    this.assertUser(user);
    const record = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    return this.safeUser(record);
  }

  normalizePhone(phone: string): string {
    const compact = phone.replace(/\s+/g, '');
    if (compact.startsWith('+218')) {
      return compact;
    }
    return compact.startsWith('0') ? `+218${compact.slice(1)}` : `+218${compact}`;
  }

  private async assertOtpDatabaseGuardrails(phone: string): Promise<void> {
    const now = new Date();
    const cooldownMs = this.otpResendCooldownMs();
    const cooldownStart = new Date(now.getTime() - cooldownMs);
    const recentChallenge = await this.prisma.userOtpChallenge.findFirst({
      where: { phone, createdAt: { gte: cooldownStart } },
      orderBy: { createdAt: 'desc' },
    });
    if (recentChallenge) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((cooldownMs - (now.getTime() - recentChallenge.createdAt.getTime())) / 1000),
      );
      throw new HttpException(
        {
          message: 'OTP request limit exceeded',
          retryAfterSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    await this.assertOtpWindowLimit(
      phone,
      new Date(now.getTime() - 60 * 60 * 1000),
      this.otpPhoneHourlyLimit(),
    );
    await this.assertOtpWindowLimit(
      phone,
      new Date(now.getTime() - 24 * 60 * 60 * 1000),
      this.otpPhoneDailyLimit(),
    );
  }

  private async assertOtpWindowLimit(
    phone: string,
    since: Date,
    limit: number,
  ): Promise<void> {
    const count = await this.prisma.userOtpChallenge.count({
      where: { phone, createdAt: { gte: since } },
    });
    if (count >= limit) {
      throw new HttpException('OTP request limit exceeded', HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  safeUser(user: Awaited<ReturnType<PrismaService['user']['findUniqueOrThrow']>>) {
    return {
      id: user.id,
      phone: user.phone,
      name: user.name,
      preferredCityId: user.cityId,
      areaId: user.areaId,
      phoneVerifiedAt: user.phoneVerifiedAt,
    };
  }

  private async principal(userId: string): Promise<AuthPrincipal> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    return {
      id: user.id,
      type: 'user',
      phone: user.phone,
      name: user.name,
      role: 'user',
      permissions: [],
    };
  }

  private assertUser(user: AuthPrincipal): void {
    if (user.type !== 'user' || user.role !== 'user') {
      throw new UnauthorizedException();
    }
  }

  private audit(action: string, principal: AuthPrincipal | null, context: RequestContext) {
    return this.auditLogs.recordAuthEvent({
      action,
      principal,
      requestId: context.requestId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });
  }

  private auditOtpRequested(
    phone: string,
    channel: OtpChannel,
    reason: OtpReason,
    providerStatus: string,
    context: RequestContext,
  ) {
    return this.auditLogs.recordUserAction({
      action: 'user_otp_requested',
      principal: null,
      entityType: 'auth',
      entityId: null,
      newValue: {
        phoneHash: this.hashAuditValue(phone),
        channel,
        reason,
        providerStatus,
      },
      requestId: context.requestId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });
  }

  private hashOtp(phone: string, code: string): string {
    return createHmac('sha256', this.otpSecret()).update(`${phone}:${code}`).digest('hex');
  }

  private hashAuditValue(value: string): string {
    return createHmac('sha256', this.otpSecret()).update(value).digest('hex');
  }

  private safeCompare(left: string, right: string): boolean {
    const leftBuffer = Buffer.from(left);
    const rightBuffer = Buffer.from(right);
    return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
  }

  private otpSecret(): string {
    return (
      this.config.get<string>('security.otpHashSecret') ??
      this.config.get<string>('security.jwtRefreshSecret') ??
      'local_dev_otp_secret'
    );
  }

  private otpIpHourlyLimit(): number {
    const configured = this.config.get<number>('security.otpIpHourlyLimit');
    return configured && configured > 0 ? configured : 200;
  }

  private otpGlobalDailyLimit(): number {
    const configured = this.config.get<number>('security.otpGlobalDailyLimit');
    return configured && configured > 0 ? configured : OTP_GLOBAL_DAILY_LIMIT;
  }

  private otpResendCooldownMs(): number {
    const configured = this.config.get<number>('security.otpResendCooldownSeconds');
    return (configured && configured > 0 ? configured : OTP_RESEND_COOLDOWN_MS / 1000) * 1000;
  }

  private otpPhoneHourlyLimit(): number {
    const configured = this.config.get<number>('security.otpPhoneHourlyLimit');
    return configured && configured > 0 ? configured : OTP_PHONE_HOURLY_LIMIT;
  }

  private otpPhoneDailyLimit(): number {
    const configured = this.config.get<number>('security.otpPhoneDailyLimit');
    return configured && configured > 0 ? configured : OTP_PHONE_DAILY_LIMIT;
  }

  private defaultOtpChannel(): OtpChannel {
    const configured = this.config.get<string>('security.otpDefaultChannel');
    return otpChannels.includes(configured as OtpChannel)
      ? (configured as OtpChannel)
      : DEFAULT_OTP_CHANNEL;
  }

  private fallbackOtpChannel(): OtpChannel | null {
    const configured = this.config.get<string>('security.otpFallbackChannel');
    return otpChannels.includes(configured as OtpChannel) ? (configured as OtpChannel) : null;
  }

  private isDevelopment(): boolean {
    return allowsDevelopmentOtp(this.config.get<string>('app.env'));
  }
}
