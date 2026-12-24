import { Module } from "@nestjs/common";
import { AbuseProtectionModule } from "../abuse-protection/abuse-protection.module";
import { AuditLogsModule } from "../audit-logs/audit-logs.module";
import {
  AdminOfferReportsController,
  MerchantOfferReportsController,
  PublicOfferReportsController,
} from "./offer-reports.controller";
import { OfferReportsService } from "./offer-reports.service";

@Module({
  imports: [AbuseProtectionModule, AuditLogsModule],
  controllers: [PublicOfferReportsController, AdminOfferReportsController, MerchantOfferReportsController],
  providers: [OfferReportsService],
  exports: [OfferReportsService],
})
export class OfferReportsModule {}
