import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('offers')
@Public()
@Controller('offers')
export class OffersController {
  @Get()
  listOffers() {
    return {
      data: [],
      status: 'stub',
    };
  }

  @Get(':id')
  getOffer(@Param('id') id: string) {
    return {
      id,
      status: 'stub',
    };
  }
}
