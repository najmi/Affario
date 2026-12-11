import { Module } from '@nestjs/common';
import { AbuseProtectionService } from './abuse-protection.service';
import { PrismaRateLimitStore, RATE_LIMIT_STORE } from './rate-limit-store';

@Module({
  providers: [
    PrismaRateLimitStore,
    { provide: RATE_LIMIT_STORE, useExisting: PrismaRateLimitStore },
    AbuseProtectionService,
  ],
  exports: [AbuseProtectionService],
})
export class AbuseProtectionModule {}
