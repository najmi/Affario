import { Body, Controller, Get, Param, Patch, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SWAGGER_ACCESS_TOKEN } from '../../common/constants/swagger.constants';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthPrincipal } from '../../common/types/auth-principal';
import { RequestWithContext } from '../../common/types/request-with-context';
import { AdminOffersService } from './admin-offers.service';
import { AdminOfferQueueQueryDto, AdminOfferReasonDto } from './dto/admin-offer.dto';

@ApiTags('admin-offers')
@ApiBearerAuth(SWAGGER_ACCESS_TOKEN)
@Controller('admin/offers')
@Roles('super_admin', 'admin', 'operations_manager', 'content_reviewer')
@Permissions('review_deals')
export class AdminOffersController {
  constructor(private readonly adminOffers: AdminOffersService) {}

  @Get('review-queue')
  async reviewQueue(@Query() query: AdminOfferQueueQueryDto, @Req() request: RequestWithContext) {
    return this.envelope(await this.adminOffers.reviewQueue(query), request);
  }

  @Get(':id')
  async detail(@Param('id') id: string, @Req() request: RequestWithContext) {
    return this.envelope(await this.adminOffers.detail(id), request);
  }

  @Patch(':id/approve')
  async approve(
    @CurrentUser() user: AuthPrincipal,
    @Param('id') id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.adminOffers.approve(user, id, this.context(request)),
      request,
    );
  }

  @Patch(':id/reject')
  async reject(
    @CurrentUser() user: AuthPrincipal,
    @Param('id') id: string,
    @Body() body: AdminOfferReasonDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.adminOffers.reject(user, id, body.reason, this.context(request)),
      request,
    );
  }

  @Patch(':id/pause')
  async pause(
    @CurrentUser() user: AuthPrincipal,
    @Param('id') id: string,
    @Body() body: AdminOfferReasonDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.adminOffers.pause(user, id, body.reason, this.context(request)),
      request,
    );
  }

  @Patch(':id/resume')
  async resume(
    @CurrentUser() user: AuthPrincipal,
    @Param('id') id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.adminOffers.resume(user, id, this.context(request)),
      request,
    );
  }

  private envelope(data: unknown, request: RequestWithContext) {
    return { success: true, data, requestId: request.requestId };
  }

  private context(request: RequestWithContext) {
    return {
      requestId: request.requestId,
      ipAddress: request.ip,
      userAgent: request.header('user-agent'),
    };
  }
}
