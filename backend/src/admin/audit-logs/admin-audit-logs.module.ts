import { Module } from '@nestjs/common';
import { PrismaModule } from '../../database/prisma.module';
import { AdminAuditLogsController } from './admin-audit-logs.controller';

@Module({
  imports: [PrismaModule],
  controllers: [AdminAuditLogsController],
})
export class AdminAuditLogsModule {}
