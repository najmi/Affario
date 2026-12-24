import { OfferReportsModule } from "./offer-reports/offer-reports.module";
import { ShareModule } from "./share/share.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { AbuseProtectionModule } from "./abuse-protection/abuse-protection.module";
import { AdminAuditLogsModule } from "./admin/audit-logs/admin-audit-logs.module";
import { AdminUsersModule } from "./admin/admin-users/admin-users.module";
import { AdminOffersModule } from "./admin/offers/admin-offers.module";
import { AuditLogsModule } from "./audit-logs/audit-logs.module";
import { AuthModule } from "./auth/auth.module";
import { CategoriesModule } from "./categories/categories.module";
import { configuration } from "./config/configuration";
import { DatabaseModule } from "./database/database.module";
import { PrismaModule } from "./database/prisma.module";
import { EngagementModule } from "./engagement/engagement.module";
import { HealthModule } from "./health/health.module";
import { MerchantApiModule } from "./merchant/merchant-api.module";
import { MediaModule } from "./media/media.module";
import { OffersModule } from "./offers/offers.module";
import { PilotOpsModule } from "./pilot-ops/pilot-ops.module";
import { PublicApiModule } from "./public-api/public-api.module";
import { StoreSuggestionsModule } from "./store-suggestions/store-suggestions.module";
import { UserAuthModule } from "./user-auth/user-auth.module";
import { UsersModule } from "./users/users.module";
import { AuthGuard } from "./common/guards/auth.guard";
import { PermissionsGuard } from "./common/guards/permissions.guard";
import { RolesGuard } from "./common/guards/roles.guard";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    DatabaseModule,
    PrismaModule,
    EngagementModule,
    HealthModule,
    AuthModule,
    CategoriesModule,
    OffersModule,
    PilotOpsModule,
    PublicApiModule,
    MediaModule,
    MerchantApiModule,
    StoreSuggestionsModule,
    UserAuthModule,
    UsersModule,
    NotificationsModule,
    ShareModule,
    OfferReportsModule,
    AdminAuditLogsModule,
    AdminUsersModule,
    AdminOffersModule,
    AuditLogsModule,
    AbuseProtectionModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
