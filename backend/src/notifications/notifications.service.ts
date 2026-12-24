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
const KEEP_ALERTS_MS = 60 * DAY_MS;
const INBOX_LIMIT = 50;
/** New-offer alerts a person can get in one day, across all stores. */
export const MAX_NEW_OFFER_ALERTS_PER_DAY = 3;
/** No alerts are created from 22:00 to 08:59 Tripoli time; they wait for the morning. */
const QUIET_FROM_HOUR = 22;
const QUIET_UNTIL_HOUR = 9;
const TRIPOLI = "Africa/Tripoli";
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

export type AlertSettings = { newOffers: boolean; offerEnding: boolean };

type NewOfferGroup = {
  userId: string;
  key: string;
  storeId: string;
  storeName: string;
  /** Newest first. */
  offers: Array<{ id: string; title: string }>;
};

const tripoliFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TRIPOLI,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
});

export function tripoliClock(value: Date): { date: string; hour: number } {
  const parts = Object.fromEntries(tripoliFormat.formatToParts(value).map((part) => [part.type, part.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) % 24 };
}

function tripoliDay(value: Date): string {
  return tripoliClock(value).date;
}

export function isQuietHour(hour: number): boolean {
  return hour >= QUIET_FROM_HOUR || hour < QUIET_UNTIL_HOUR;
}

function groupCount(data: Prisma.JsonValue | null): number {
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const count = Number((data as Record<string, unknown>).count);
    return Number.isFinite(count) ? count : 0;
  }
  return 0;
}

function clip(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

/** "عرض", "عرضين", "3 عروض", "11 عرضاً" with "جديد" agreeing. */
function newOffersPhrase(count: number): string {
  if (count === 2) return "عرضين جديدين";
  if (count >= 3 && count <= 10) return `${count} عروض جديدة`;
  return `${count} عرضاً جديداً`;
}

export function newOfferAlertContent(group: Pick<NewOfferGroup, "storeId" | "storeName" | "offers">) {
  const count = group.offers.length;
  const latest = group.offers[0];
  if (count === 1) {
    return {
      title: `عرض جديد من ${group.storeName}`,
      body: latest.title,
      entityType: "offer",
      entityId: latest.id,
      data: { count },
    };
  }
  return {
    title: `${group.storeName} نشر ${newOffersPhrase(count)}`,
    body: `آخرها: ${latest.title}`,
    entityType: "store",
    entityId: group.storeId,
    data: { count },
  };
}

export function endingAlertContent(offers: Array<{ id: string; title: string; storeName: string }>) {
  const count = offers.length;
  if (count === 1) {
    return {
      title: `ينتهي غداً: ${offers[0].title}`,
      body: offers[0].storeName,
      entityType: "offer",
      entityId: offers[0].id,
      data: { count },
    };
  }
  const title =
    count === 2
      ? "عرضان من عروضك المحفوظة ينتهيان غداً"
      : `${count} من عروضك المحفوظة تنتهي غداً`;
  return {
    title,
    body: clip(offers.map((offer) => offer.title).join("، "), 140),
    entityType: "favorites",
    entityId: null,
    data: { count },
  };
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
    const clock = tripoliClock(now);
    if (isQuietHour(clock.hour)) return 0;
    const today = utcDay(now);
    const yesterday = tripoliDay(new Date(now.getTime() - DAY_MS));
    const rows = await tx.$queryRaw<Array<{
      user_id: string;
      store_id: string;
      store_name: string;
      offer_id: string;
      title: string;
      day: string;
    }>>`
      SELECT f.user_id, d.store_id, s.name_ar AS store_name, d.id AS offer_id, d.title,
        to_char(d.created_at AT TIME ZONE ${TRIPOLI}, 'YYYY-MM-DD') AS day
      FROM deals d
      JOIN stores s ON s.id = d.store_id
      JOIN categories c ON c.id = d.category_id
      JOIN followed_stores f ON f.store_id = d.store_id
      JOIN users u ON u.id = f.user_id
      WHERE ${liveOfferSql(today)}
        AND d.created_at >= ${new Date(now.getTime() - 2 * DAY_MS)}
        AND u.status = 'active'
        AND u.alerts_new_offers = true
      ORDER BY d.created_at DESC`;

    // One alert per person, store and day; only today's and yesterday's offers.
    const groups = new Map<string, NewOfferGroup>();
    for (const row of rows) {
      if (row.day !== clock.date && row.day !== yesterday) continue;
      const key = `new:${row.store_id}:${row.day}`;
      const groupId = `${row.user_id}|${key}`;
      const group = groups.get(groupId) ?? {
        userId: row.user_id,
        key,
        storeId: row.store_id,
        storeName: row.store_name,
        offers: [],
      };
      group.offers.push({ id: row.offer_id, title: row.title });
      groups.set(groupId, group);
    }
    if (groups.size === 0) return 0;

    const userIds = [...new Set([...groups.values()].map((group) => group.userId))];
    const existing = await tx.notification.findMany({
      where: {
        userId: { in: userIds },
        type: ALERT_TYPES.newOfferFromFollowedStore,
        createdAt: { gte: new Date(now.getTime() - 3 * DAY_MS) },
      },
      select: { id: true, userId: true, dedupeKey: true, data: true, createdAt: true },
    });
    const existingByKey = new Map(existing.map((row) => [`${row.userId}|${row.dedupeKey}`, row]));
    const createdToday = new Map<string, number>();
    for (const row of existing) {
      if (tripoliDay(row.createdAt) === clock.date) {
        createdToday.set(row.userId, (createdToday.get(row.userId) ?? 0) + 1);
      }
    }

    let changed = 0;
    const inserts: Prisma.NotificationCreateManyInput[] = [];
    // Stores with more new offers get the limited daily slots first.
    const ordered = [...groups.values()].sort((a, b) => b.offers.length - a.offers.length);
    for (const group of ordered) {
      const content = newOfferAlertContent(group);
      const current = existingByKey.get(`${group.userId}|${group.key}`);
      if (current) {
        if (groupCount(current.data) >= group.offers.length) continue;
        // More offers from the same store today: update the same alert.
        await tx.notification.update({
          where: { id: current.id },
          data: { ...content, readAt: null, updatedAt: now },
        });
        changed += 1;
        continue;
      }
      const sentToday = createdToday.get(group.userId) ?? 0;
      if (sentToday >= MAX_NEW_OFFER_ALERTS_PER_DAY) continue;
      createdToday.set(group.userId, sentToday + 1);
      inserts.push({
        userId: group.userId,
        type: ALERT_TYPES.newOfferFromFollowedStore,
        dedupeKey: group.key,
        status: "sent",
        sentAt: now,
        ...content,
      });
    }
    if (inserts.length > 0) {
      const result = await tx.notification.createMany({ data: inserts, skipDuplicates: true });
      changed += result.count;
    }
    return changed;
  }

  private async createEndingFavoriteAlerts(tx: Prisma.TransactionClient, now: Date): Promise<number> {
    if (isQuietHour(tripoliClock(now).hour)) return 0;
    const today = utcDay(now);
    const tomorrow = new Date(today.getTime() + DAY_MS);
    const key = `ending:${tomorrow.toISOString().slice(0, 10)}`;
    const rows = await tx.$queryRaw<Array<{ user_id: string; offer_id: string; title: string; store_name: string }>>`
      SELECT f.user_id, d.id AS offer_id, d.title, s.name_ar AS store_name
      FROM deals d
      JOIN stores s ON s.id = d.store_id
      JOIN categories c ON c.id = d.category_id
      JOIN favorite_deals f ON f.deal_id = d.id
      JOIN users u ON u.id = f.user_id
      WHERE ${liveOfferSql(today)}
        AND d.end_date = ${tomorrow}::date
        AND u.status = 'active'
        AND u.alerts_offer_ending = true
      ORDER BY d.title`;
    // One reminder per person per day, listing every saved offer ending tomorrow.
    const byUser = new Map<string, Array<{ id: string; title: string; storeName: string }>>();
    for (const row of rows) {
      const list = byUser.get(row.user_id) ?? [];
      list.push({ id: row.offer_id, title: row.title, storeName: row.store_name });
      byUser.set(row.user_id, list);
    }
    if (byUser.size === 0) return 0;

    const existing = await tx.notification.findMany({
      where: { userId: { in: [...byUser.keys()] }, dedupeKey: key },
      select: { id: true, userId: true, data: true },
    });
    const existingByUser = new Map(existing.map((row) => [row.userId, row]));
    let changed = 0;
    const inserts: Prisma.NotificationCreateManyInput[] = [];
    for (const [userId, offers] of byUser) {
      const content = endingAlertContent(offers);
      const current = existingByUser.get(userId);
      if (current) {
        if (groupCount(current.data) === offers.length) continue;
        // A reminder is not marked unread again just because the list changed.
        await tx.notification.update({ where: { id: current.id }, data: { ...content, updatedAt: now } });
        changed += 1;
        continue;
      }
      inserts.push({
        userId,
        type: ALERT_TYPES.favoriteOfferEndingTomorrow,
        dedupeKey: key,
        status: "sent",
        sentAt: now,
        ...content,
      });
    }
    if (inserts.length > 0) {
      const result = await tx.notification.createMany({ data: inserts, skipDuplicates: true });
      changed += result.count;
    }
    return changed;
  }

  async settings(userId: string): Promise<AlertSettings> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { alertsNewOffers: true, alertsOfferEnding: true },
    });
    if (!user) throw new NotFoundException();
    return { newOffers: user.alertsNewOffers, offerEnding: user.alertsOfferEnding };
  }

  async updateSettings(userId: string, changes: Partial<AlertSettings>): Promise<AlertSettings> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(changes.newOffers === undefined ? {} : { alertsNewOffers: changes.newOffers }),
        ...(changes.offerEnding === undefined ? {} : { alertsOfferEnding: changes.offerEnding }),
      },
      select: { alertsNewOffers: true, alertsOfferEnding: true },
    });
    return { newOffers: user.alertsNewOffers, offerEnding: user.alertsOfferEnding };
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
