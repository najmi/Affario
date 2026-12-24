import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../database/prisma.service";

export const ALERT_TYPES = {
  newOfferFromFollowedStore: "followed_store_new_offer",
  favoriteOfferEndingTomorrow: "favorite_offer_ending",
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;
const JOB_INTERVAL_MS = 15 * 60 * 1000;
const JOB_FIRST_RUN_DELAY_MS = 30 * 1000;
// Offers created in this window and live now count as new. Older live offers
// never produce an alert, so turning the job on does not flood followers.
const NEW_OFFER_WINDOW_MS = 3 * DAY_MS;
const KEEP_ALERTS_MS = 60 * DAY_MS;
const INBOX_LIMIT = 50;
// Any number works; it only has to be the same for every server instance so
// two instances never run the job at the same time.
const JOB_LOCK_KEY = 72_610_401;

export type InboxAlert = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  entityType: string | null;
  entityId: string | null;
  createdAt: string;
  read: boolean;
};

/** A live offer, matching the public publishing rules. */
function liveOfferSql(today: Date) {
  return Prisma.sql`
    d.status = 'active'
    AND d.start_date <= ${today}::date
    AND d.end_date >= ${today}::date
    AND s.status = 'active'
    AND c.status = 'active'
    AND (
      (d.scope = 'store' AND d.branch_id IS NULL)
      OR (d.scope = 'branch' AND EXISTS (
        SELECT 1 FROM branches b WHERE b.id = d.branch_id AND b.status = 'active'
      ))
    )`;
}

function utcDay(value: Date): Date {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
}

@Injectable()
export class NotificationsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationsService.name);
  private timer?: NodeJS.Timeout;
  private firstRun?: NodeJS.Timeout;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    if (!this.jobEnabled()) return;
    this.firstRun = setTimeout(() => void this.runJob(), JOB_FIRST_RUN_DELAY_MS);
    this.firstRun.unref();
    this.timer = setInterval(() => void this.runJob(), JOB_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.firstRun) clearTimeout(this.firstRun);
    if (this.timer) clearInterval(this.timer);
  }

  private jobEnabled(): boolean {
    const setting = process.env.AFFARIO_ALERTS_JOB;
    if (setting === "off" || setting === "false") return false;
    return process.env.NODE_ENV !== "test";
  }

  /** Creates any due alerts. Safe to run often and on several instances. */
  async runJob(now = new Date()): Promise<{ newOffer: number; ending: number; removed: number }> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const locked = await tx.$queryRaw<Array<{ locked: boolean }>>`
          SELECT pg_try_advisory_xact_lock(${JOB_LOCK_KEY}) AS locked`;
        if (!locked[0]?.locked) return { newOffer: 0, ending: 0, removed: 0 };
        const newOffer = await this.createNewOfferAlerts(tx, now);
        const ending = await this.createEndingFavoriteAlerts(tx, now);
        const removed = await tx.notification.deleteMany({
          where: { createdAt: { lt: new Date(now.getTime() - KEEP_ALERTS_MS) } },
        });
        if (newOffer || ending) {
          this.logger.log(`alerts created: new offers ${newOffer}, ending favourites ${ending}`);
        }
        return { newOffer, ending, removed: removed.count };
      });
    } catch (error) {
      this.logger.error(`alerts job failed: ${(error as Error).message}`);
      return { newOffer: 0, ending: 0, removed: 0 };
    }
  }

  private async createNewOfferAlerts(tx: Prisma.TransactionClient, now: Date): Promise<number> {
    const today = utcDay(now);
    const createdAfter = new Date(now.getTime() - NEW_OFFER_WINDOW_MS);
    return tx.$executeRaw`
      INSERT INTO notifications (user_id, type, title, body, entity_type, entity_id, status, sent_at)
      SELECT f.user_id, ${ALERT_TYPES.newOfferFromFollowedStore},
        'عرض جديد من ' || s.name_ar, d.title, 'offer', d.id, 'sent', now()
      FROM deals d
      JOIN stores s ON s.id = d.store_id
      JOIN categories c ON c.id = d.category_id
      JOIN followed_stores f ON f.store_id = d.store_id
      WHERE ${liveOfferSql(today)}
        AND d.created_at >= ${createdAfter}
      ON CONFLICT (user_id, type, entity_id) DO NOTHING`;
  }

  private async createEndingFavoriteAlerts(tx: Prisma.TransactionClient, now: Date): Promise<number> {
    const today = utcDay(now);
    const tomorrow = new Date(today.getTime() + DAY_MS);
    return tx.$executeRaw`
      INSERT INTO notifications (user_id, type, title, body, entity_type, entity_id, status, sent_at)
      SELECT f.user_id, ${ALERT_TYPES.favoriteOfferEndingTomorrow},
        'ينتهي غداً: ' || d.title, s.name_ar, 'offer', d.id, 'sent', now()
      FROM deals d
      JOIN stores s ON s.id = d.store_id
      JOIN categories c ON c.id = d.category_id
      JOIN favorite_deals f ON f.deal_id = d.id
      WHERE ${liveOfferSql(today)}
        AND d.end_date = ${tomorrow}::date
      ON CONFLICT (user_id, type, entity_id) DO NOTHING`;
  }

  async inbox(userId: string): Promise<{ unreadCount: number; alerts: InboxAlert[] }> {
    const [rows, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: INBOX_LIMIT,
      }),
      this.unreadCount(userId),
    ]);
    return {
      unreadCount,
      alerts: rows.map((row) => ({
        id: row.id,
        type: row.type,
        title: row.title,
        body: row.body,
        entityType: row.entityType,
        entityId: row.entityId,
        createdAt: row.createdAt.toISOString(),
        read: row.readAt !== null,
      })),
    };
  }

  unreadCount(userId: string): Promise<number> {
    return this.prisma.notification.count({ where: { userId, readAt: null } });
  }

  async markRead(userId: string, alertId: string): Promise<{ unreadCount: number }> {
    const result = await this.prisma.notification.updateMany({
      where: { id: alertId, userId },
      data: { readAt: new Date() },
    });
    if (result.count === 0) {
      const exists = await this.prisma.notification.findFirst({
        where: { id: alertId, userId },
        select: { id: true },
      });
      if (!exists) throw new NotFoundException();
    }
    return { unreadCount: await this.unreadCount(userId) };
  }

  async markAllRead(userId: string): Promise<{ unreadCount: number }> {
    await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { unreadCount: 0 };
  }
}
