import { Module } from '@nestjs/common';
import { AuditLogsModule } from '../../audit-logs/audit-logs.module';
import { PrismaModule } from '../../database/prisma.module';
import { AdminSelfController, AdminUsersController } from './admin-users.controller';
import { AdminUsersService } from './admin-users.service';

@Module({
  imports: [PrismaModule, AuditLogsModule],
  controllers: [AdminUsersController, AdminSelfController],
  providers: [AdminUsersService],
})
export class AdminUsersModule {}
