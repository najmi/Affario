import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { SWAGGER_ACCESS_TOKEN } from '../common/constants/swagger.constants';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import { RequestWithContext } from '../common/types/request-with-context';
import { AuthService } from './auth.service';
import {
  AuthEnvelopeDto,
  LoginDto,
  LogoutEnvelopeDto,
  MeEnvelopeDto,
  RefreshDto,
} from './dto/auth.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @ApiOkResponse({ type: AuthEnvelopeDto })
  async login(@Body() body: LoginDto, @Req() request: RequestWithContext): Promise<AuthEnvelopeDto> {
    return {
      success: true,
      data: await this.authService.login(body.identifier, body.password, this.context(request)),
      requestId: request.requestId,
    };
  }

  @Public()
  @Post('refresh')
  @ApiOkResponse({ type: AuthEnvelopeDto })
  async refresh(
    @Body() body: RefreshDto,
    @Req() request: RequestWithContext,
  ): Promise<AuthEnvelopeDto> {
    return {
      success: true,
      data: await this.authService.refresh(body.refreshToken, this.context(request)),
      requestId: request.requestId,
    };
  }

  @Post('logout')
  @ApiBearerAuth(SWAGGER_ACCESS_TOKEN)
  @ApiOkResponse({ type: LogoutEnvelopeDto })
  async logout(
    @CurrentUser() user: AuthPrincipal,
    @Req() request: RequestWithContext,
  ): Promise<LogoutEnvelopeDto> {
    await this.authService.logout(user, this.context(request));
    return {
      success: true,
      data: { loggedOut: true },
      requestId: request.requestId,
    };
  }

  @Get('me')
  @ApiBearerAuth(SWAGGER_ACCESS_TOKEN)
  @ApiOkResponse({ type: MeEnvelopeDto })
  async me(
    @CurrentUser() user: AuthPrincipal,
    @Req() request: RequestWithContext,
  ): Promise<MeEnvelopeDto> {
    return {
      success: true,
      data: await this.authService.toSafeUser(user),
      requestId: request.requestId,
    };
  }

  private context(request: RequestWithContext) {
    return {
      requestId: request.requestId,
      ipAddress: request.ip,
      userAgent: request.header('user-agent'),
    };
  }
}
