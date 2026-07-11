import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('merchants')
@Public()
@Controller('merchants')
export class MerchantsController {
  @Get()
  listMerchants() {
    return {
      data: [],
      status: 'stub',
    };
  }

  @Get(':id')
  getMerchant(@Param('id') id: string) {
    return {
      id,
      status: 'stub',
    };
  }
}
