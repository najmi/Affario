import { randomUUID } from 'crypto';
import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AbuseProtectionService } from '../abuse-protection/abuse-protection.service';
import { SWAGGER_ACCESS_TOKEN } from '../common/constants/swagger.constants';
import { isHoneypotFilled } from '../common/utils/honeypot';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import { RequestWithContext } from '../common/types/request-with-context';
import {
  PilotOfferMutationDto,
  CategoryOrderDto,
  CategoryMoveDto,
  PilotOfferSubmissionDto,
  PilotStoreMutationDto,
  PilotStoreSubmissionDto,
  PilotSubmissionStatusDto,
} from './dto/pilot-ops.dto';
import { PilotOpsService } from './pilot-ops.service';

@ApiTags('pilot-ops')
@ApiBearerAuth(SWAGGER_ACCESS_TOKEN)
@Controller('pilot-ops')
@Roles('super_admin', 'admin')
export class PilotOpsController {
  constructor(private readonly pilotOps: PilotOpsService) {}

  @Get('dashboard')
  async dashboard(@Req() request: RequestWithContext) {
    return this.envelope(await this.pilotOps.dashboard(), request);
  }

  @Get('analytics')
  async analytics(@Req() request: RequestWithContext) {
    return this.envelope(await this.pilotOps.analytics(), request);
  }

  @Get('references')
  async references(@Req() request: RequestWithContext) {
    return this.envelope(await this.pilotOps.references(), request);
  }

  @Patch('categories/:id/order')
  async updateCategoryOrder(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: CategoryOrderDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.pilotOps.updateCategoryOrder(id, body.sortOrder),
      request,
    );
  }

  @Patch('categories/:id/move')
  async moveCategory(@Param('id', new ParseUUIDPipe()) id: string, @Body() body: CategoryMoveDto, @Req() request: RequestWithContext) {
    return this.envelope(await this.pilotOps.moveCategory(id, body.direction), request);
  }

  @Get('stores')
  async stores(@Req() request: RequestWithContext) {
    return this.envelope(await this.pilotOps.listStores(), request);
  }

  @Get('stores/:id')
  async store(@Param('id') id: string, @Req() request: RequestWithContext) {
    return this.envelope(await this.pilotOps.storeDetail(id), request);
  }

  @Post('stores')
  async createStore(@Body() body: PilotStoreMutationDto, @Req() request: RequestWithContext) {
    return this.envelope(await this.pilotOps.createStore(body), request);
  }

  @Patch('stores/:id')
  async updateStore(
    @Param('id') id: string,
    @Body() body: PilotStoreMutationDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(await this.pilotOps.updateStore(id, body), request);
  }

  @Get('offers')
  async offers(@Req() request: RequestWithContext) {
    return this.envelope(await this.pilotOps.listOffers(), request);
  }

  @Get('offers/:id')
  async offer(@Param('id') id: string, @Req() request: RequestWithContext) {
    return this.envelope(await this.pilotOps.offerDetail(id), request);
  }

  @Post('offers')
  async createOffer(
    @CurrentUser() user: AuthPrincipal,
    @Body() body: PilotOfferMutationDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(await this.pilotOps.createOffer(user, body), request);
  }

  @Patch('offers/:id')
  async updateOffer(
    @CurrentUser() user: AuthPrincipal,
    @Param('id') id: string,
    @Body() body: PilotOfferMutationDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(await this.pilotOps.updateOffer(user, id, body), request);
  }

  @Get('submissions')
  async submissions(@Req() request: RequestWithContext) {
    return this.envelope(await this.pilotOps.listSubmissions(), request);
  }

  @Patch('submissions/:type/:id')
  async updateSubmission(
    @CurrentUser() user: AuthPrincipal,
    @Param('type') type: string,
    @Param('id') id: string,
    @Body() body: PilotSubmissionStatusDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(await this.pilotOps.updateSubmission(type, id, body, user.id), request);
  }

  private envelope(data: unknown, request: RequestWithContext) {
    return { success: true, data, requestId: request.requestId };
  }
}

@ApiTags('pilot-merchant')
@ApiBearerAuth(SWAGGER_ACCESS_TOKEN)
@Controller('pilot-merchant')
@Roles('merchant_owner')
export class PilotMerchantController {
  constructor(private readonly pilotOps: PilotOpsService) {}

  @Get('submissions')
  async submissions(@CurrentUser() user: AuthPrincipal, @Req() request: RequestWithContext) {
    return { success: true, data: await this.pilotOps.merchantSubmissions(user), requestId: request.requestId };
  }

  @Post('store-submissions')
  async storeSubmission(
    @CurrentUser() user: AuthPrincipal,
    @Body() body: PilotStoreSubmissionDto,
    @Req() request: RequestWithContext,
  ) {
    return {
      success: true,
      data: await this.pilotOps.createStoreSubmission(body, user.id),
      requestId: request.requestId,
    };
  }

  @Post('offer-submissions')
  async offerSubmission(
    @CurrentUser() user: AuthPrincipal,
    @Body() body: PilotOfferSubmissionDto,
    @Req() request: RequestWithContext,
  ) {
    return {
      success: true,
      data: await this.pilotOps.createOfferSubmission(body, user),
      requestId: request.requestId,
    };
  }
}

@ApiTags('pilot-intake')
@Controller('pilot-intake')
@Public()
export class PilotIntakeController {
  constructor(
    private readonly pilotOps: PilotOpsService,
    private readonly abuse: AbuseProtectionService,
  ) {}

  @Get('references')
  async references(@Req() request: RequestWithContext) {
    return { success: true, data: await this.pilotOps.references(), requestId: request.requestId };
  }

  @Post('store-submissions')
  async storeSubmission(@Body() body: PilotStoreSubmissionDto, @Req() request: RequestWithContext) {
    await this.abuse.assertPublicIntakeAllowed('store', request.ip);
    const data = isHoneypotFilled(body, 'pilot-intake/store-submissions')
      ? this.discardedSubmission()
      : await this.pilotOps.createStoreSubmission(body);
    return { success: true, data, requestId: request.requestId };
  }

  @Post('offer-submissions')
  async offerSubmission(@Body() body: PilotOfferSubmissionDto, @Req() request: RequestWithContext) {
    await this.abuse.assertPublicIntakeAllowed('offer', request.ip);
    const data = isHoneypotFilled(body, 'pilot-intake/offer-submissions')
      ? this.discardedSubmission()
      : await this.pilotOps.createOfferSubmission(body);
    return { success: true, data, requestId: request.requestId };
  }

  /** Looks like a normal success so bots get no signal; nothing is stored. */
  private discardedSubmission() {
    return {
      id: randomUUID(),
      status: 'pending_review',
      message: 'تم استلام الطلب وسيتم مراجعته من فريق Affario',
    };
  }
}
