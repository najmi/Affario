import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SWAGGER_ACCESS_TOKEN } from '../../common/constants/swagger.constants';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('admin-audit-logs')
@ApiBearerAuth(SWAGGER_ACCESS_TOKEN)
@Roles('super_admin', 'admin', 'operations_manager', 'analyst_viewer')
@Permissions('view_audit_logs')
@Controller('admin/audit-logs')
export class AdminAuditLogsController {
  @Get()
  listAuditLogs() {
    return {
      data: [],
      status: 'stub',
    };
  }
}
