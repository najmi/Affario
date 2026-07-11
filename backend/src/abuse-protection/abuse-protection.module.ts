import { Module } from '@nestjs/common';
import { AbuseProtectionService } from './abuse-protection.service';

@Module({
  providers: [AbuseProtectionService],
  exports: [AbuseProtectionService],
})
export class AbuseProtectionModule {}
