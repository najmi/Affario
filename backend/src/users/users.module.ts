import { Module } from "@nestjs/common";
import { AbuseProtectionModule } from "../abuse-protection/abuse-protection.module";
import { AuditLogsModule } from "../audit-logs/audit-logs.module";
import { PublicApiModule } from "../public-api/public-api.module";
import { UserAuthModule } from "../user-auth/user-auth.module";
import { UsersController } from "./users.controller";
import { UsersService } from "./users.service";

@Module({
  imports: [
    UserAuthModule,
    PublicApiModule,
    AbuseProtectionModule,
    AuditLogsModule,
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
