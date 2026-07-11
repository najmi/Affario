import { Module } from '@nestjs/common';
import { AuditLogsModule } from '../../audit-logs/audit-logs.module';
import { OffersModule } from '../../offers/offers.module';
import { AdminOffersController } from './admin-offers.controller';
import { AdminOffersService } from './admin-offers.service';

@Module({
  imports: [AuditLogsModule, OffersModule],
  controllers: [AdminOffersController],
  providers: [AdminOffersService],
})
export class AdminOffersModule {}
