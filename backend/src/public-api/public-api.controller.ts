import { Controller, Get, Param, ParseUUIDPipe, Query, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { RequestWithContext } from '../common/types/request-with-context';
import {
  PublicLocationQueryDto,
  PublicOffersQueryDto,
  PublicStoresQueryDto,
} from './dto/public-query.dto';
import { PublicApiService } from './public-api.service';

@ApiTags('public')
@Public()
@Controller('public')
export class PublicApiController {
  constructor(private readonly publicApi: PublicApiService) {}

  @Get('home')
  async home(@Query() query: PublicLocationQueryDto, @Req() request: RequestWithContext) {
    return this.envelope(await this.publicApi.home(query), request);
  }

  @Get('locations')
  @ApiOperation({ summary: 'List active public cities and their areas' })
  async locations(@Req() request: RequestWithContext) {
    return this.envelope(await this.publicApi.locations(), request);
  }

  @Get('offers')
  async offers(@Query() query: PublicOffersQueryDto, @Req() request: RequestWithContext) {
    return this.envelope(await this.publicApi.listOffers(query), request);
  }

  @Get('offers/:id')
  async offer(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(await this.publicApi.offerDetail(id), request);
  }

  @Get('stores')
  async stores(@Query() query: PublicStoresQueryDto, @Req() request: RequestWithContext) {
    return this.envelope(await this.publicApi.listStores(query), request);
  }

  @Get('stores/:id')
  async store(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.envelope(await this.publicApi.storeDetail(id), request);
  }

  private envelope(data: unknown, request: RequestWithContext) {
    return { success: true, data, requestId: request.requestId };
  }
}
