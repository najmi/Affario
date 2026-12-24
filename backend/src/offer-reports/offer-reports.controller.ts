import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";
import { SWAGGER_ACCESS_TOKEN } from "../common/constants/swagger.constants";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Permissions } from "../common/decorators/permissions.decorator";
import { Public } from "../common/decorators/public.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { AuthPrincipal } from "../common/types/auth-principal";
import { RequestWithContext } from "../common/types/request-with-context";
import {
  OFFER_REPORT_REASONS,
  OFFER_REPORT_STATUSES,
  OfferReportReason,
  OfferReportStatus,
  OfferReportsService,
} from "./offer-reports.service";

class CreateOfferReportDto {
  @IsIn(OFFER_REPORT_REASONS)
  reason!: OfferReportReason;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

class ListOfferReportsQuery {
  @IsOptional()
  @IsIn(OFFER_REPORT_STATUSES)
  status?: OfferReportStatus;
}

class CloseOfferReportsDto {
  @IsIn(["resolved", "dismissed"])
  outcome!: "resolved" | "dismissed";
}

function envelope(data: unknown, request: RequestWithContext) {
  return { success: true, data, requestId: request.requestId };
}

@ApiTags("public")
@Public()
@Controller("public/offers")
export class PublicOfferReportsController {
  constructor(private readonly reports: OfferReportsService) {}

  @Post(":id/reports")
  @ApiOperation({ summary: "Report a problem with an offer (ended, wrong price, ...)" })
  async create(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() body: CreateOfferReportDto,
    @Req() request: RequestWithContext,
  ) {
    return envelope(await this.reports.create(id, body.reason, body.notes, request.ip), request);
  }
}

@ApiTags("admin-offers")
@ApiBearerAuth(SWAGGER_ACCESS_TOKEN)
@Controller("admin/offer-reports")
@Roles("super_admin", "admin", "operations_manager", "content_reviewer")
@Permissions("review_deals")
export class AdminOfferReportsController {
  constructor(private readonly reports: OfferReportsService) {}

  @Get()
  async list(@Query() query: ListOfferReportsQuery, @Req() request: RequestWithContext) {
    return envelope(await this.reports.list(query.status ?? "open"), request);
  }

  @Patch("offers/:offerId")
  async close(
    @CurrentUser() user: AuthPrincipal,
    @Param("offerId", new ParseUUIDPipe()) offerId: string,
    @Body() body: CloseOfferReportsDto,
    @Req() request: RequestWithContext,
  ) {
    return envelope(
      await this.reports.close(user, offerId, body.outcome, {
        requestId: request.requestId,
        ipAddress: request.ip,
        userAgent: request.header("user-agent"),
      }),
      request,
    );
  }
}
