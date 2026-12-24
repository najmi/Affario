import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SWAGGER_ACCESS_TOKEN } from '../common/constants/swagger.constants';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import { RequestWithContext } from '../common/types/request-with-context';
import { SuggestStoreDto, UpdateUserProfileDto } from './dto/users.dto';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth(SWAGGER_ACCESS_TOKEN)
@Roles('user')
@Controller('users/me')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  me(@CurrentUser() user: AuthPrincipal, @Req() request: RequestWithContext) {
    return this.wrap(this.users.me(user), request);
  }

  @Patch()
  updateMe(
    @CurrentUser() user: AuthPrincipal,
    @Body() body: UpdateUserProfileDto,
    @Req() request: RequestWithContext,
  ) {
    return this.wrap(this.users.updateMe(user, body), request);
  }

  /** Deletes the signed-in user's account and personal data (store policy). */
  @Delete()
  deleteMe(@CurrentUser() user: AuthPrincipal, @Req() request: RequestWithContext) {
    return this.wrap(this.users.deleteAccount(user, this.context(request)), request);
  }

  @Get('favorites/offers')
  favoriteOffers(@CurrentUser() user: AuthPrincipal, @Req() request: RequestWithContext) {
    return this.wrap(this.users.favoriteOffers(user), request);
  }

  @Post('favorites/offers/:id')
  addFavoriteOffer(
    @CurrentUser() user: AuthPrincipal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.wrap(this.users.addFavoriteOffer(user, id), request);
  }

  @Delete('favorites/offers/:id')
  removeFavoriteOffer(
    @CurrentUser() user: AuthPrincipal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.wrap(this.users.removeFavoriteOffer(user, id), request);
  }

  @Get('favorites/stores')
  favoriteStores(@CurrentUser() user: AuthPrincipal, @Req() request: RequestWithContext) {
    return this.wrap(this.users.favoriteStores(user), request);
  }

  @Post('favorites/stores/:id')
  addFavoriteStore(
    @CurrentUser() user: AuthPrincipal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.wrap(this.users.addFavoriteStore(user, id), request);
  }

  @Delete('favorites/stores/:id')
  removeFavoriteStore(
    @CurrentUser() user: AuthPrincipal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.wrap(this.users.removeFavoriteStore(user, id), request);
  }

  @Get('favorites/categories')
  favoriteCategories(@CurrentUser() user: AuthPrincipal, @Req() request: RequestWithContext) {
    return this.wrap(this.users.favoriteCategories(user), request);
  }

  @Post('favorites/categories/:id')
  addFavoriteCategory(
    @CurrentUser() user: AuthPrincipal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.wrap(this.users.addFavoriteCategory(user, id), request);
  }

  @Delete('favorites/categories/:id')
  removeFavoriteCategory(
    @CurrentUser() user: AuthPrincipal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.wrap(this.users.removeFavoriteCategory(user, id), request);
  }

  @Post('suggest-stores')
  suggestStore(
    @CurrentUser() user: AuthPrincipal,
    @Body() body: SuggestStoreDto,
    @Req() request: RequestWithContext,
  ) {
    return this.wrap(this.users.suggestStore(user, body, this.context(request)), request);
  }

  @Get('suggest-stores')
  suggestions(@CurrentUser() user: AuthPrincipal, @Req() request: RequestWithContext) {
    return this.wrap(this.users.suggestions(user), request);
  }

  private async wrap(data: Promise<unknown>, request: RequestWithContext) {
    return { success: true, data: await data, requestId: request.requestId };
  }

  private context(request: RequestWithContext) {
    return {
      requestId: request.requestId,
      ipAddress: request.ip,
      userAgent: request.header('user-agent'),
    };
  }
}
