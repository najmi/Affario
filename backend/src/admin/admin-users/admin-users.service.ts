import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { generateTemporaryPassword, hashPassword, verifyPassword } from '../../auth/password';
import { AuthPrincipal } from '../../common/types/auth-principal';
import { PrismaService } from '../../database/prisma.service';
import { ChangeOwnPasswordDto, CreateAdminUserDto, UpdateAdminUserDto } from './dto/admin-users.dto';

/** Roles that belong to merchants or app users; never assignable to an admin account. */
const NON_ADMIN_ROLES = new Set(['merchant_owner', 'merchant_staff', 'user']);
const SUPER_ADMIN = 'super_admin';

export interface RequestContext {
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
}

type AdminRecord = {
  id: string;
  email: string;
  name: string;
  roleId: string;
  status: string;
  lastLoginAt: Date | null;
  createdAt: Date;
};

type RoleRecord = { id: string; name: string; displayName: string; status: string };

/**
 * Admin account management. Rules that keep the system recoverable:
 * - nobody changes their own role or status (no accidental self-lockout);
 * - only a super admin can grant, remove or reset a super admin;
 * - the last active super admin can't be disabled or demoted;
 * - disabling or resetting an account ends all of its sessions.
 */
@Injectable()
export class AdminUsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async list() {
    const [admins, roles] = await Promise.all([
      this.prisma.adminUser.findMany({ orderBy: { createdAt: 'asc' } }),
      this.prisma.role.findMany(),
    ]);
    const roleById = new Map(roles.map((role) => [role.id, role]));
    return admins.map((admin) => this.present(admin, roleById.get(admin.roleId)));
  }

  async assignableRoles() {
    const roles = await this.prisma.role.findMany({
      where: { status: 'active' },
      orderBy: { name: 'asc' },
    });
    return roles
      .filter((role) => !NON_ADMIN_ROLES.has(role.name))
      .map((role) => ({ name: role.name, displayName: role.displayName }));
  }

  async create(actor: AuthPrincipal, body: CreateAdminUserDto, context: RequestContext) {
    const role = await this.assignableRole(body.roleName);
    this.assertMayManageRole(actor, role.name);
    const existing = await this.prisma.adminUser.findUnique({ where: { email: body.email } });
    if (existing) {
      throw new ConflictException('An admin with this email already exists.');
    }

    const temporaryPassword = generateTemporaryPassword();
    const admin = await this.prisma.adminUser.create({
      data: {
        email: body.email,
        name: body.name,
        roleId: role.id,
        status: 'active',
        passwordHash: await hashPassword(temporaryPassword),
      },
    });
    await this.audit(actor, 'admin_user_created', admin.id, null, {
      email: admin.email,
      name: admin.name,
      role: role.name,
    }, context);
    return { admin: this.present(admin, role), temporaryPassword };
  }

  async update(
    actor: AuthPrincipal,
    id: string,
    body: UpdateAdminUserDto,
    context: RequestContext,
  ) {
    const admin = await this.findAdmin(id);
    const currentRole = await this.roleOf(admin);
    const nextRole = body.roleName ? await this.assignableRole(body.roleName) : currentRole;
    const roleChanges = nextRole.id !== currentRole.id;
    const statusChanges = body.status !== undefined && body.status !== admin.status;

    if (admin.id === actor.id && (roleChanges || statusChanges)) {
      throw new BadRequestException("You can't change your own role or status.");
    }
    if (roleChanges) {
      this.assertMayManageRole(actor, currentRole.name);
      this.assertMayManageRole(actor, nextRole.name);
    }
    if (statusChanges) {
      this.assertMayManageRole(actor, currentRole.name);
    }
    const losesSuperAdmin =
      currentRole.name === SUPER_ADMIN &&
      admin.status === 'active' &&
      (nextRole.name !== SUPER_ADMIN || body.status === 'disabled');
    if (losesSuperAdmin) {
      await this.assertAnotherActiveSuperAdmin(admin.id, currentRole.id);
    }

    const before = { name: admin.name, role: currentRole.name, status: admin.status };
    const updated = await this.prisma.adminUser.update({
      where: { id: admin.id },
      data: {
        name: body.name ?? undefined,
        roleId: nextRole.id,
        status: body.status ?? undefined,
        updatedAt: new Date(),
      },
    });
    if (body.status === 'disabled' && statusChanges) {
      await this.revokeSessions(admin.id);
    }
    await this.audit(
      actor,
      'admin_user_updated',
      admin.id,
      before,
      { name: updated.name, role: nextRole.name, status: updated.status },
      context,
    );
    return this.present(updated, nextRole);
  }

  async resetPassword(actor: AuthPrincipal, id: string, context: RequestContext) {
    const admin = await this.findAdmin(id);
    if (admin.id === actor.id) {
      throw new BadRequestException('Use "change my password" for your own account.');
    }
    const role = await this.roleOf(admin);
    this.assertMayManageRole(actor, role.name);

    const temporaryPassword = generateTemporaryPassword();
    await this.prisma.adminUser.update({
      where: { id: admin.id },
      data: { passwordHash: await hashPassword(temporaryPassword), updatedAt: new Date() },
    });
    await this.revokeSessions(admin.id);
    await this.audit(actor, 'admin_user_password_reset', admin.id, null, null, context);
    return { temporaryPassword };
  }

  async changeOwnPassword(actor: AuthPrincipal, body: ChangeOwnPasswordDto, context: RequestContext) {
    const admin = await this.findAdmin(actor.id);
    if (!(await verifyPassword(body.currentPassword, admin.passwordHash))) {
      throw new UnauthorizedException('Current password is incorrect.');
    }
    if (body.currentPassword === body.newPassword) {
      throw new BadRequestException('The new password must be different.');
    }
    await this.prisma.adminUser.update({
      where: { id: admin.id },
      data: { passwordHash: await hashPassword(body.newPassword), updatedAt: new Date() },
    });
    // Sign out every other device; keep the session that made the change.
    await this.revokeSessions(admin.id, actor.sessionId);
    await this.audit(actor, 'admin_password_changed', admin.id, null, null, context);
    return { changed: true };
  }

  private async findAdmin(id: string) {
    const admin = await this.prisma.adminUser.findUnique({ where: { id } });
    if (!admin) throw new NotFoundException();
    return admin;
  }

  private async roleOf(admin: { roleId: string }): Promise<RoleRecord> {
    const role = await this.prisma.role.findUnique({ where: { id: admin.roleId } });
    if (!role) throw new NotFoundException('Role not found.');
    return role;
  }

  private async assignableRole(name: string): Promise<RoleRecord> {
    const role = await this.prisma.role.findUnique({ where: { name } });
    if (!role || role.status !== 'active' || NON_ADMIN_ROLES.has(role.name)) {
      throw new BadRequestException('Unknown or unassignable role.');
    }
    return role;
  }

  private assertMayManageRole(actor: AuthPrincipal, roleName: string): void {
    if (roleName === SUPER_ADMIN && actor.role !== SUPER_ADMIN) {
      throw new ForbiddenException('Only a super admin can manage super admin accounts.');
    }
  }

  private async assertAnotherActiveSuperAdmin(exceptId: string, superAdminRoleId: string) {
    const others = await this.prisma.adminUser.count({
      where: { roleId: superAdminRoleId, status: 'active', id: { not: exceptId } },
    });
    if (others === 0) {
      throw new BadRequestException('At least one active super admin must remain.');
    }
  }

  private async revokeSessions(adminId: string, keepSessionId?: string): Promise<void> {
    await this.prisma.userSession.updateMany({
      where: {
        principalType: 'admin',
        principalId: adminId,
        revokedAt: null,
        ...(keepSessionId ? { id: { not: keepSessionId } } : {}),
      },
      data: { revokedAt: new Date() },
    });
  }

  private present(admin: AdminRecord, role?: RoleRecord) {
    return {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: role ? { name: role.name, displayName: role.displayName } : null,
      status: admin.status,
      lastLoginAt: admin.lastLoginAt,
      createdAt: admin.createdAt,
    };
  }

  private audit(
    actor: AuthPrincipal,
    action: string,
    entityId: string,
    oldValue: Record<string, string> | null,
    newValue: Record<string, string> | null,
    context: RequestContext,
  ) {
    return this.auditLogs.recordAdminAction({
      action,
      principal: actor,
      entityType: 'admin_user',
      entityId,
      oldValue,
      newValue,
      requestId: context.requestId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });
  }
}
