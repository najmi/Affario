import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SWAGGER_ACCESS_TOKEN } from '../common/constants/swagger.constants';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import { RequestWithContext } from '../common/types/request-with-context';
import { RequestUserOtpDto, UserRefreshDto, VerifyUserOtpDto } from './dto/user-auth.dto';
import { UserAuthService } from './user-auth.service';

@ApiTags('user-auth')
@Controller('user-auth')
export class UserAuthController {
  constructor(private readonly userAuth: UserAuthService) {}

  @Public()
  @Post('request-otp')
  requestOtp(@Body() body: RequestUserOtpDto, @Req() request: RequestWithContext) {
    return this.wrap(
      this.userAuth.requestOtp(
        body.phone,
        this.context(request),
        body.reason,
        body.preferredChannel,
      ),
      request,
    );
  }

  @Public()
  @Post('verify-otp')
  verifyOtp(@Body() body: VerifyUserOtpDto, @Req() request: RequestWithContext) {
    return this.wrap(
      this.userAuth.verifyOtp(body.phone, body.code, this.context(request)),
      request,
    );
  }

  @Public()
  @Post('refresh')
  refresh(@Body() body: UserRefreshDto, @Req() request: RequestWithContext) {
    return this.wrap(
      this.userAuth.refresh(body.refreshToken, this.context(request)),
      request,
    );
  }

  @Post('logout')
  @ApiBearerAuth(SWAGGER_ACCESS_TOKEN)
  @Roles('user')
  async logout(@CurrentUser() user: AuthPrincipal, @Req() request: RequestWithContext) {
    await this.userAuth.logout(user, this.context(request));
    return this.envelope({ loggedOut: true }, request);
  }

  @Get('me')
  @ApiBearerAuth(SWAGGER_ACCESS_TOKEN)
  @Roles('user')
  me(@CurrentUser() user: AuthPrincipal, @Req() request: RequestWithContext) {
    return this.wrap(this.userAuth.me(user), request);
  }

  private async wrap(data: Promise<unknown>, request: RequestWithContext) {
    return this.envelope(await data, request);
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
