import { Module } from '@nestjs/common';
import { OfferPublishingService } from './offer-publishing.service';

@Module({
  providers: [OfferPublishingService],
  exports: [OfferPublishingService],
})
export class OffersModule {}
