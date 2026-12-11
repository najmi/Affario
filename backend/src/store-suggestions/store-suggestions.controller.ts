import { randomUUID } from "crypto";
import { Body, Controller, Post, Req } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Public } from "../common/decorators/public.decorator";
import { isHoneypotFilled } from "../common/utils/honeypot";
import { RequestWithContext } from "../common/types/request-with-context";
import { SuggestStoreDto } from "../users/dto/users.dto";
import { UsersService } from "../users/users.service";

@ApiTags("store-suggestions")
@Public()
@Controller("store-suggestions")
export class StoreSuggestionsController {
  constructor(private readonly users: UsersService) {}

  @Post()
  async createStoreSuggestion(
    @Body() body: SuggestStoreDto,
    @Req() request: RequestWithContext,
  ) {
    if (isHoneypotFilled(body, "store-suggestions")) {
      // Same shape as a first-time suggestion; nothing is stored.
      return this.envelope({ id: randomUUID(), status: "new", requestCount: 1 }, request);
    }
    return this.envelope(await this.users.suggestStoreGuest(body, {
      requestId: request.requestId,
      ipAddress: request.ip,
      userAgent: request.header("user-agent"),
    }), request);
  }

  private envelope(data: unknown, request: RequestWithContext) {
    return { success: true, data, requestId: request.requestId };
  }
}
