import { Module } from '@nestjs/common';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { MediaModule } from '../media/media.module';
import { OffersModule } from '../offers/offers.module';
import { MerchantApiController } from './merchant-api.controller';
import { MerchantApiService } from './merchant-api.service';

@Module({
  imports: [AuditLogsModule, OffersModule, MediaModule],
  controllers: [MerchantApiController],
  providers: [MerchantApiService],
})
export class MerchantApiModule {}
