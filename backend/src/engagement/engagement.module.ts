import { Module } from "@nestjs/common";
import { AbuseProtectionModule } from "../abuse-protection/abuse-protection.module";
import { PublicApiModule } from "../public-api/public-api.module";
import { EngagementController } from "./engagement.controller";
import { EngagementService } from "./engagement.service";

@Module({
  imports: [AbuseProtectionModule, PublicApiModule],
  controllers: [EngagementController],
  providers: [EngagementService],
  exports: [EngagementService],
})
export class EngagementModule {}
