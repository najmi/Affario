import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { OffersModule } from '../offers/offers.module';
import { MediaModule } from '../media/media.module';
import { PublicApiController } from './public-api.controller';
import { PublicApiService } from './public-api.service';

@Module({
  imports: [CategoriesModule, OffersModule, MediaModule],
  controllers: [PublicApiController],
  providers: [PublicApiService],
  exports: [PublicApiService],
})
export class PublicApiModule {}
