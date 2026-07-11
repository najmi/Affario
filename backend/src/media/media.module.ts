import { Module } from '@nestjs/common';
import { AbuseProtectionModule } from '../abuse-protection/abuse-protection.module';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { LocalMediaStorageService } from './local-media-storage.service';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';

@Module({
  imports: [AbuseProtectionModule, AuditLogsModule],
  controllers: [MediaController],
  providers: [LocalMediaStorageService, MediaService],
  exports: [MediaService],
})
export class MediaModule {}
