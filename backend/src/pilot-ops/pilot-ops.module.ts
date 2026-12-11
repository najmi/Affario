import { AbuseProtectionModule } from '../abuse-protection/abuse-protection.module';
import { Module } from '@nestjs/common';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { PrismaModule } from '../database/prisma.module';
import { MediaModule } from '../media/media.module';
import { EngagementModule } from '../engagement/engagement.module';
import { PilotIntakeController, PilotMerchantController, PilotOpsController } from './pilot-ops.controller';
import { PilotOpsService } from './pilot-ops.service';

@Module({
  imports: [PrismaModule, MediaModule, AuditLogsModule, EngagementModule, AbuseProtectionModule],
  controllers: [PilotOpsController, PilotMerchantController, PilotIntakeController],
  providers: [PilotOpsService],
})
export class PilotOpsModule {}
