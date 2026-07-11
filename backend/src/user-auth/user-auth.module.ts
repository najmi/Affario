import { Module } from '@nestjs/common';
import { AbuseProtectionModule } from '../abuse-protection/abuse-protection.module';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { AuthModule } from '../auth/auth.module';
import { OtpProviderService } from './otp-provider.service';
import { UserAuthController } from './user-auth.controller';
import { UserAuthService } from './user-auth.service';

@Module({
  imports: [AuthModule, AbuseProtectionModule, AuditLogsModule],
  controllers: [UserAuthController],
  providers: [UserAuthService, OtpProviderService],
  exports: [UserAuthService],
})
export class UserAuthModule {}
