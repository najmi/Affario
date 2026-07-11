import { Module } from '@nestjs/common';
import { AbuseProtectionModule } from '../abuse-protection/abuse-protection.module';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
  imports: [AbuseProtectionModule, AuditLogsModule],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
