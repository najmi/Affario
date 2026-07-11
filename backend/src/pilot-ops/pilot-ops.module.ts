import { Module } from '@nestjs/common';
import { PrismaModule } from '../database/prisma.module';
import { MediaModule } from '../media/media.module';
import { PilotIntakeController, PilotMerchantController, PilotOpsController } from './pilot-ops.controller';
import { PilotOpsService } from './pilot-ops.service';

@Module({
  imports: [PrismaModule, MediaModule],
  controllers: [PilotOpsController, PilotMerchantController, PilotIntakeController],
  providers: [PilotOpsService],
})
export class PilotOpsModule {}
