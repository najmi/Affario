import { Controller, Get, Param, ParseUUIDPipe, Post, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { SWAGGER_ACCESS_TOKEN } from "../common/constants/swagger.constants";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { AuthPrincipal } from "../common/types/auth-principal";
import { RequestWithContext } from "../common/types/request-with-context";
import { NotificationsService } from "./notifications.service";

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
