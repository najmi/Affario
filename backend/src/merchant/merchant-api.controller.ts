import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { SWAGGER_ACCESS_TOKEN } from "../common/constants/swagger.constants";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { AuthPrincipal } from "../common/types/auth-principal";
import { RequestWithContext } from "../common/types/request-with-context";
import {
  OfferMediaDto,
  ProcessStoreMediaDto,
  StoreMediaDto,
} from "../media/dto/media.dto";
import {
  BranchMutationDto,
  OfferMutationDto,
  OfferStatusDto,
  PartialBranchMutationDto,
  PartialOfferMutationDto,
  RecordVisitDto,
  StoreProfileMutationDto,
} from "./dto/merchant-api.dto";
import { MerchantApiService } from "./merchant-api.service";
import { parseReportPeriod } from "../engagement/merchant-report.service";

@ApiTags("merchant")
@ApiBearerAuth(SWAGGER_ACCESS_TOKEN)
@Controller("merchant")
@Roles("merchant_owner", "merchant_staff")
export class MerchantApiController {
  constructor(private readonly merchantApi: MerchantApiService) {}

  @Get("me")
  async me(
    @CurrentUser() user: AuthPrincipal,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(await this.merchantApi.getMe(user), request);
  }

  @Get("store")
  async store(
    @CurrentUser() user: AuthPrincipal,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(await this.merchantApi.getStore(user), request);
  }

  @Get("performance")
  async performance(
    @CurrentUser() user: AuthPrincipal,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(await this.merchantApi.performance(user), request);
  }

  @Get("report")
  async report(
    @CurrentUser() user: AuthPrincipal,
    @Query("days") days: string | undefined,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.merchantApi.report(user, parseReportPeriod(days)),
      request,
    );
  }

  @Get("visits/today")
  async todayVisits(
    @CurrentUser() user: AuthPrincipal,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(await this.merchantApi.todayVisits(user), request);
  }

  @Post("visits")
  async recordVisit(
    @CurrentUser() user: AuthPrincipal,
    @Body() body: RecordVisitDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(await this.merchantApi.recordVisit(user, body.offerId), request);
  }

  @Post("visits/undo")
  async undoVisit(
    @CurrentUser() user: AuthPrincipal,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(await this.merchantApi.undoVisit(user), request);
  }

  @Patch("store")
  @Roles("merchant_owner")
  async updateStore(
    @CurrentUser() user: AuthPrincipal,
    @Body() body: StoreProfileMutationDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.merchantApi.updateStore(user, body, this.context(request)),
      request,
    );
  }

  @Patch("store/media")
  @Roles("merchant_owner")
  async updateStoreMedia(
    @CurrentUser() user: AuthPrincipal,
    @Body() body: StoreMediaDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.merchantApi.updateStoreMedia(
        user,
        body,
        this.context(request),
      ),
      request,
    );
  }

  @Post("store/media/process")
  @Roles("merchant_owner")
  async processStoreMedia(
    @CurrentUser() user: AuthPrincipal,
    @Body() body: ProcessStoreMediaDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.merchantApi.processStoreMedia(
        user,
        body,
        this.context(request),
      ),
      request,
    );
  }

  @Get("branches")
  async branches(
    @CurrentUser() user: AuthPrincipal,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(await this.merchantApi.listBranches(user), request);
  }

  @Post("branches")
  @Roles("merchant_owner")
  async createBranch(
    @CurrentUser() user: AuthPrincipal,
    @Body() body: BranchMutationDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.merchantApi.createBranch(user, body, this.context(request)),
      request,
    );
  }

  @Patch("branches/:id")
  @Roles("merchant_owner")
  async updateBranch(
    @CurrentUser() user: AuthPrincipal,
    @Param("id") id: string,
    @Body() body: PartialBranchMutationDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.merchantApi.updateBranch(
        user,
        id,
        body,
        this.context(request),
      ),
      request,
    );
  }

  @Delete("branches/:id")
  @Roles("merchant_owner")
  async disableBranch(
    @CurrentUser() user: AuthPrincipal,
    @Param("id") id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.merchantApi.disableBranch(user, id, this.context(request)),
      request,
    );
  }

  @Patch("branches/:id/activate")
  @Roles("merchant_owner")
  async activateBranch(
    @CurrentUser() user: AuthPrincipal,
    @Param("id") id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.merchantApi.activateBranch(user, id, this.context(request)),
      request,
    );
  }

  @Get("offers")
  async offers(
    @CurrentUser() user: AuthPrincipal,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(await this.merchantApi.listOffers(user), request);
  }

  @Get("offers/:id")
  async offer(
    @CurrentUser() user: AuthPrincipal,
    @Param("id") id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(await this.merchantApi.getOffer(user, id), request);
  }

  @Post("offers")
  @Roles("merchant_owner")
  async createOffer(
    @CurrentUser() user: AuthPrincipal,
    @Body() body: OfferMutationDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.merchantApi.createOffer(user, body, this.context(request)),
      request,
    );
  }

  @Patch("offers/:id")
  @Roles("merchant_owner")
  async updateOffer(
    @CurrentUser() user: AuthPrincipal,
    @Param("id") id: string,
    @Body() body: PartialOfferMutationDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.merchantApi.updateOffer(user, id, body, this.context(request)),
      request,
    );
  }

  @Delete("offers/:id")
  @Roles("merchant_owner")
  async deleteDraftOffer(
    @CurrentUser() user: AuthPrincipal,
    @Param("id") id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.merchantApi.archiveDraftOffer(user, id, this.context(request)),
      request,
    );
  }

  @Patch("offers/:id/submit")
  @Roles("merchant_owner")
  async submitOffer(
    @CurrentUser() user: AuthPrincipal,
    @Param("id") id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.merchantApi.submitOfferForReview(
        user,
        id,
        this.context(request),
      ),
      request,
    );
  }

  @Patch("offers/:id/media")
  @Roles("merchant_owner")
  async updateOfferMedia(
    @CurrentUser() user: AuthPrincipal,
    @Param("id") id: string,
    @Body() body: OfferMediaDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.merchantApi.updateOfferMedia(
        user,
        id,
        body,
        this.context(request),
      ),
      request,
    );
  }

  @Patch("offers/:id/status")
  @Roles("merchant_owner")
  async updateOfferStatus(
    @CurrentUser() user: AuthPrincipal,
    @Param("id") id: string,
    @Body() body: OfferStatusDto,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(
      await this.merchantApi.updateOfferStatus(
        user,
        id,
        body,
        this.context(request),
      ),
      request,
    );
  }

  private envelope(data: unknown, request: RequestWithContext) {
    return {
      success: true,
      data,
      requestId: request.requestId,
    };
  }

  private context(request: RequestWithContext) {
    return {
      requestId: request.requestId,
      ipAddress: request.ip,
      userAgent: request.header("user-agent"),
    };
  }
}
