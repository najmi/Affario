import { Module } from '@nestjs/common';
import { OffersController } from './offers.controller';
import { OfferPublishingService } from './offer-publishing.service';

@Module({
  controllers: [OffersController],
  providers: [OfferPublishingService],
  exports: [OfferPublishingService],
})
export class OffersModule {}
