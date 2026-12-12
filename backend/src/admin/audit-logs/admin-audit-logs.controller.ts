import { Controller, Get, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { SWAGGER_ACCESS_TOKEN } from '../../common/constants/swagger.constants';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RequestWithContext } from '../../common/types/request-with-context';
import { PrismaService } from '../../database/prisma.service';

export class AuditLogQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  action?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  entityType?: string;

  @IsOptional()
  @IsUUID()
  entityId?: string;

  @IsOptional()
  @IsUUID()
  adminUserId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 50;
}

@ApiTags('admin-audit-logs')
@ApiBearerAuth(SWAGGER_ACCESS_TOKEN)
@Roles('super_admin', 'admin', 'operations_manager', 'analyst_viewer')
@Permissions('view_audit_logs')
@Controller('admin/audit-logs')
export class AdminAuditLogsController {
  constructor(private readonly prisma: PrismaService) {}

  /** Newest first. Read-only: the log has no update or delete endpoints. */
  @Get()
  async listAuditLogs(@Query() query: AuditLogQueryDto, @Req() request: RequestWithContext) {
    const where = {
      action: query.action || undefined,
      entityType: query.entityType || undefined,
      entityId: query.entityId || undefined,
      adminUserId: query.adminUserId || undefined,
    };
    const [total, rows] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);
    const adminIds = [...new Set(rows.map((row) => row.adminUserId).filter(Boolean))] as string[];
    const admins = adminIds.length
      ? await this.prisma.adminUser.findMany({
          where: { id: { in: adminIds } },
          select: { id: true, email: true, name: true },
        })
      : [];
    const adminById = new Map(admins.map((admin) => [admin.id, admin]));

    return {
      success: true,
      data: {
        items: rows.map((row) => ({
          id: row.id,
          createdAt: row.createdAt,
          action: row.action,
          role: row.role,
          entityType: row.entityType,
          entityId: row.entityId,
          oldValue: row.oldValue,
          newValue: row.newValue,
          reason: row.reason,
          ipAddress: row.ipAddress,
          admin: row.adminUserId ? adminById.get(row.adminUserId) ?? { id: row.adminUserId } : null,
        })),
        pagination: {
          page: query.page,
          limit: query.limit,
          total,
          totalPages: Math.ceil(total / query.limit),
        },
      },
      requestId: request.requestId,
    };
  }
}
