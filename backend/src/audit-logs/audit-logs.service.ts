import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PrismaService } from '../database/prisma.service';

interface AuthAuditEvent {
  action: string;
  principal: AuthPrincipal | null;
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
}

interface SensitiveAuditEvent extends AuthAuditEvent {
  entityType: string;
  entityId?: string | null;
  oldValue?: Prisma.InputJsonObject | null;
  newValue?: Prisma.InputJsonObject | null;
  reason?: string | null;
}

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  recordSensitiveAction(): void {
    // Real append-only audit persistence is scheduled for the domain implementation sprint.
  }

  async recordMerchantAction(event: SensitiveAuditEvent): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        adminUserId: null,
        role: event.principal?.role ?? 'unknown',
        action: event.action,
        entityType: event.entityType,
        entityId: event.entityId ?? null,
        oldValue: event.oldValue ?? undefined,
        newValue: event.newValue ?? undefined,
        reason: event.reason ?? null,
        ipAddress: event.ipAddress,
        userAgent: event.userAgent,
        requestId: event.requestId ?? 'system_merchant_event',
      },
    });
  }

  async recordAdminAction(event: SensitiveAuditEvent): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        adminUserId: event.principal?.type === 'admin' ? event.principal.id : null,
        role: event.principal?.role ?? 'unknown',
        action: event.action,
        entityType: event.entityType,
        entityId: event.entityId ?? null,
        oldValue: event.oldValue ?? undefined,
        newValue: event.newValue ?? undefined,
        reason: event.reason ?? null,
        ipAddress: event.ipAddress,
        userAgent: event.userAgent,
        requestId: event.requestId ?? 'system_admin_event',
      },
    });
  }

  async recordUserAction(event: SensitiveAuditEvent): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        adminUserId: null,
        role: event.principal?.role ?? 'user',
        action: event.action,
        entityType: event.entityType,
        entityId: event.entityId ?? null,
        oldValue: event.oldValue ?? undefined,
        newValue: event.newValue ?? undefined,
        reason: event.reason ?? null,
        ipAddress: event.ipAddress,
        userAgent: event.userAgent,
        requestId: event.requestId ?? 'system_user_event',
      },
    });
  }

  async recordAuthEvent(event: AuthAuditEvent): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        adminUserId: event.principal?.type === 'admin' ? event.principal.id : null,
        role: event.principal?.role ?? 'unknown',
        action: event.action,
        entityType: 'auth',
        entityId: event.principal?.id,
        reason: null,
        ipAddress: event.ipAddress,
        userAgent: event.userAgent,
        requestId: event.requestId ?? 'system_auth_event',
      },
    });
  }
}
