import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Req } from "@nestjs/common";
import { IsBoolean, IsOptional } from "class-validator";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { SWAGGER_ACCESS_TOKEN } from "../common/constants/swagger.constants";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { AuthPrincipal } from "../common/types/auth-principal";
import { RequestWithContext } from "../common/types/request-with-context";
import { NotificationsService } from "./notifications.service";

class AlertSettingsDto {
  @IsOptional()
  @IsBoolean()
  newOffers?: boolean;

  @IsOptional()
  @IsBoolean()
  offerEnding?: boolean;
}

@ApiTags("users")
@ApiBearerAuth(SWAGGER_ACCESS_TOKEN)
@Roles("user")
@Controller("users/me/notifications")
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: "Latest alerts for the signed-in user, newest first" })
  inbox(@CurrentUser() user: AuthPrincipal, @Req() request: RequestWithContext) {
    return this.wrap(this.notifications.inbox(user.id), request);
  }

  @Get("unread-count")
  async unreadCount(@CurrentUser() user: AuthPrincipal, @Req() request: RequestWithContext) {
    return this.wrap(
      this.notifications.unreadCount(user.id).then((unreadCount) => ({ unreadCount })),
      request,
    );
  }

  @Get("settings")
  @ApiOperation({ summary: "Which alerts the signed-in user wants" })
  settings(@CurrentUser() user: AuthPrincipal, @Req() request: RequestWithContext) {
    return this.wrap(this.notifications.settings(user.id), request);
  }

  @Patch("settings")
  updateSettings(
    @CurrentUser() user: AuthPrincipal,
    @Body() body: AlertSettingsDto,
    @Req() request: RequestWithContext,
  ) {
    return this.wrap(this.notifications.updateSettings(user.id, body), request);
  }

  @Post("read-all")
  markAllRead(@CurrentUser() user: AuthPrincipal, @Req() request: RequestWithContext) {
    return this.wrap(this.notifications.markAllRead(user.id), request);
  }

  @Post(":id/read")
  markRead(
    @CurrentUser() user: AuthPrincipal,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.wrap(this.notifications.markRead(user.id, id), request);
  }

  private async wrap(data: Promise<unknown>, request: RequestWithContext) {
    return { success: true, data: await data, requestId: request.requestId };
  }
}
