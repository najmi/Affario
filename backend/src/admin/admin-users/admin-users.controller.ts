import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SWAGGER_ACCESS_TOKEN } from '../../common/constants/swagger.constants';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthPrincipal } from '../../common/types/auth-principal';
import { RequestWithContext } from '../../common/types/request-with-context';
import { AdminUsersService } from './admin-users.service';
import { ChangeOwnPasswordDto, CreateAdminUserDto, UpdateAdminUserDto } from './dto/admin-users.dto';

/** Managing other admin accounts: needs the manage_admin_users permission. */
@ApiTags('admin-users')
@ApiBearerAuth(SWAGGER_ACCESS_TOKEN)
@Roles('super_admin', 'operations_manager')
@Permissions('manage_admin_users')
@Controller('admin/admin-users')
export class AdminUsersController {
  constructor(private readonly adminUsers: AdminUsersService) {}

  @Get()
  async list(@Req() request: RequestWithContext) {
    return envelope(await this.adminUsers.list(), request);
  }

  @Get('roles')
  async roles(@Req() request: RequestWithContext) {
    return envelope(await this.adminUsers.assignableRoles(), request);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthPrincipal,
    @Body() body: CreateAdminUserDto,
    @Req() request: RequestWithContext,
  ) {
    return envelope(await this.adminUsers.create(user, body, context(request)), request);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthPrincipal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateAdminUserDto,
    @Req() request: RequestWithContext,
  ) {
    return envelope(await this.adminUsers.update(user, id, body, context(request)), request);
  }

  @Post(':id/reset-password')
  async resetPassword(
    @CurrentUser() user: AuthPrincipal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: RequestWithContext,
  ) {
    return envelope(await this.adminUsers.resetPassword(user, id, context(request)), request);
  }
}

/** Any signed-in admin changing their own password. */
@ApiTags('admin-users')
@ApiBearerAuth(SWAGGER_ACCESS_TOKEN)
@Roles(
  'super_admin',
  'admin',
  'operations_manager',
  'content_reviewer',
  'sales_agent',
  'support_agent',
  'marketing_manager',
  'analyst_viewer',
)
@Controller('admin/me')
export class AdminSelfController {
  constructor(private readonly adminUsers: AdminUsersService) {}

  @Post('password')
  async changePassword(
    @CurrentUser() user: AuthPrincipal,
    @Body() body: ChangeOwnPasswordDto,
    @Req() request: RequestWithContext,
  ) {
    return envelope(await this.adminUsers.changeOwnPassword(user, body, context(request)), request);
  }
}

function envelope(data: unknown, request: RequestWithContext) {
  return { success: true, data, requestId: request.requestId };
}

function context(request: RequestWithContext) {
  return {
    requestId: request.requestId,
    ipAddress: request.ip,
    userAgent: request.header('user-agent'),
  };
}
