import { Body, Controller, Param, ParseUUIDPipe, Post, Req } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { IsIn, IsString, MaxLength, MinLength } from "class-validator";
import { Public } from "../common/decorators/public.decorator";
import { RequestWithContext } from "../common/types/request-with-context";
import { ContactChannel, EngagementService } from "./engagement.service";

/** The app's random per-launch id, used only for rate limits. */
function sessionOf(request: RequestWithContext): string | undefined {
  return request.header("x-affario-session") ?? undefined;
}

class ContactClickDto {
  @IsIn(["WHATSAPP", "CALL", "SHARE"])
  channel!: ContactChannel;
}

class SearchZeroResultDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  query!: string;

  @IsIn(["GENERAL", "OFFERS", "STORES"])
  scope!: "GENERAL" | "OFFERS" | "STORES";
}

@ApiTags("public")
@Public()
@Controller("public/engagement")
export class EngagementController {
  constructor(private readonly engagement: EngagementService) {}

  @Post("offers/:id/impression")
  @ApiOperation({ summary: "Record a qualified visible offer card, not a read or unique user" })
  async offerImpression(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: RequestWithContext,
  ) {
    await this.engagement.recordOfferImpression(id, request.ip, sessionOf(request));
    return this.envelope(request);
  }

  @Post("offers/:id/details-open")
  @ApiOperation({ summary: "Record a successful public offer details opening" })
  async offerDetailsOpen(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: RequestWithContext,
  ) {
    await this.engagement.recordOfferDetailsOpen(id, request.ip, sessionOf(request));
    return this.envelope(request);
  }

  @Post("stores/:id/details-open")
  @ApiOperation({ summary: "Record a successful public store details opening" })
  async storeDetailsOpen(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: RequestWithContext,
  ) {
    await this.engagement.recordStoreDetailsOpen(id, request.ip, sessionOf(request));
    return this.envelope(request);
  }

  @Post("offers/:id/directions-click")
  async offerDirectionsClick(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: RequestWithContext,
  ) {
    await this.engagement.recordOfferDirectionsClick(id, request.ip, sessionOf(request));
    return this.envelope(request);
  }

  @Post("stores/:id/directions-click")
  async storeDirectionsClick(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: RequestWithContext,
  ) {
    await this.engagement.recordStoreDirectionsClick(id, request.ip, sessionOf(request));
    return this.envelope(request);
  }

  @Post("offers/:id/contact-click")
  @ApiOperation({ summary: "Record a WhatsApp, call or share tap on an offer" })
  async offerContactClick(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() body: ContactClickDto,
    @Req() request: RequestWithContext,
  ) {
    await this.engagement.recordOfferContactClick(id, body.channel, request.ip, sessionOf(request));
    return this.envelope(request);
  }

  @Post("stores/:id/contact-click")
  @ApiOperation({ summary: "Record a WhatsApp, call or share tap on a store" })
  async storeContactClick(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() body: ContactClickDto,
    @Req() request: RequestWithContext,
  ) {
    await this.engagement.recordStoreContactClick(id, body.channel, request.ip, sessionOf(request));
    return this.envelope(request);
  }

  @Post("search-zero-result")
  async searchZeroResult(
    @Body() body: SearchZeroResultDto,
    @Req() request: RequestWithContext,
  ) {
    await this.engagement.recordSearchZeroResult(
      body.query,
      body.scope,
      request.ip, sessionOf(request));
    return this.envelope(request);
  }

  private envelope(request: RequestWithContext) {
    return { success: true, data: {}, requestId: request.requestId };
  }
}
