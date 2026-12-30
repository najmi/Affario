import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../database/prisma.service";
import { CONTACT_EVENT_TYPES } from "./engagement.service";

export const SELF_REPORTED_VISIT = "VISIT_SELF_REPORT";
export const REPORT_PERIODS = [7, 30, 90] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];

const DAY_MS = 24 * 60 * 60 * 1000;
const UNDO_WINDOW_MS = 15 * 60 * 1000;
// A search is only shown to merchants once several people made it, so a
// single person's query is never exposed.
const UNMET_SEARCH_MIN_COUNT = 3;
const MIN_STORES_FOR_COMPARISON = 3;
const MAX_REPORT_OFFERS = 50;
const REPORT_TIME_ZONE = "Africa/Tripoli";

const EVENT = {
  impression: "OFFER_IMPRESSION",
  offerOpen: "OFFER_DETAILS_OPEN",
  storeOpen: "STORE_DETAILS_OPEN",
  directions: "DIRECTIONS_CLICK",
  whatsapp: CONTACT_EVENT_TYPES.WHATSAPP,
  call: CONTACT_EVENT_TYPES.CALL,
  share: CONTACT_EVENT_TYPES.SHARE,
  visit: SELF_REPORTED_VISIT,
} as const;

const REPORT_EVENT_TYPES = Object.values(EVENT);
// Interest a person showed in the store, used for the "when" charts.
const ACTIVITY_EVENT_TYPES = [
  EVENT.offerOpen,
  EVENT.storeOpen,
  EVENT.directions,
  EVENT.whatsapp,
  EVENT.call,
  EVENT.share,
];

export type ReportMetrics = {
  impressions: number;
  offerOpens: number;
  storeOpens: number;
  directions: number;
  whatsapp: number;
  calls: number;
  shares: number;
  saves: number;
  newFollowers: number;
  reportedVisits: number;
};

export type ReportOffer = {
  id: string;
  title: string;
  status: string;
  startDate: string;
  endDate: string;
  impressions: number;
  opens: number;
  directions: number;
  contacts: number;
  saves: number;
};

export type MerchantReport = {
  period: { days: ReportPeriod; from: string; to: string };
  current: ReportMetrics;
  previous: ReportMetrics;
  followersTotal: number;
  offers: ReportOffer[];
  bestOfferId: string | null;
  activity: { byWeekday: number[]; byHour: number[] };
  category: {
    name: string;
    storesCompared: number;
    averageOpens: number;
    averageDirections: number;
    yourOpens: number;
    yourDirections: number;
  } | null;
  unmetSearches: Array<{ query: string; count: number }>;
};

function emptyMetrics(): ReportMetrics {
  return {
    impressions: 0,
    offerOpens: 0,
    storeOpens: 0,
    directions: 0,
    whatsapp: 0,
    calls: 0,
    shares: 0,
    saves: 0,
    newFollowers: 0,
    reportedVisits: 0,
  };
}

function applyEventCount(metrics: ReportMetrics, eventType: string, count: number) {
  switch (eventType) {
    case EVENT.impression: metrics.impressions = count; break;
    case EVENT.offerOpen: metrics.offerOpens = count; break;
    case EVENT.storeOpen: metrics.storeOpens = count; break;
    case EVENT.directions: metrics.directions = count; break;
    case EVENT.whatsapp: metrics.whatsapp = count; break;
    case EVENT.call: metrics.calls = count; break;
    case EVENT.share: metrics.shares = count; break;
    case EVENT.visit: metrics.reportedVisits = count; break;
  }
}

export function parseReportPeriod(raw: unknown): ReportPeriod {
  if (raw === undefined || raw === null || raw === "") return 30;
  const value = Number(raw);
  if (!REPORT_PERIODS.includes(value as ReportPeriod)) {
    throw new BadRequestException("days must be 7, 30 or 90");
  }
  return value as ReportPeriod;
}

function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

const CATEGORY_CACHE_TTL_MS = 10 * 60 * 1000;
const CATEGORY_CACHE_MAX = 500;
type CategoryTotals = Array<{ store_id: string; opens: number; directions: number }>;

@Injectable()
export class MerchantReportService {
  // Every store in a category reads the same totals; computing them per
  // request scanned the whole category's events each time.
  private readonly categoryCache = new Map<string, { expiresAt: number; rows: CategoryTotals }>();
  // Merchants of one category opening their reports together shared nothing
  // until the first query finished: under load the same 0.8 s query ran 15
  // times. Requests now wait for the query already running.
  private readonly categoryInFlight = new Map<string, Promise<CategoryTotals>>();

  constructor(private readonly prisma: PrismaService) {}

  async report(storeId: string, days: ReportPeriod, now = new Date()): Promise<MerchantReport> {
    const to = now;
    const from = new Date(to.getTime() - days * DAY_MS);
    const previousFrom = new Date(from.getTime() - days * DAY_MS);

    const store = await this.prisma.store.findUnique({
      where: { id: storeId },
      select: { id: true, categoryId: true },
    });
    if (!store) throw new NotFoundException();
    const categoryRow = await this.prisma.category.findUnique({
      where: { id: store.categoryId },
      select: { nameAr: true },
    });

    const [eventRows, saveRows, followerRows, offerEventRows, offerSaveRows, activityRows, offers, category, unmet] =
      await Promise.all([
        this.prisma.$queryRaw<Array<{ event_type: string; current: number; previous: number }>>`
          SELECT event_type,
            COUNT(*) FILTER (WHERE created_at >= ${from})::int AS current,
            COUNT(*) FILTER (WHERE created_at < ${from})::int AS previous
          FROM analytics_events
          WHERE store_id = ${storeId}::uuid
            AND created_at >= ${previousFrom} AND created_at < ${to}
            AND event_type IN (${Prisma.join(REPORT_EVENT_TYPES)})
          GROUP BY event_type`,
        this.prisma.$queryRaw<Array<{ current: number; previous: number }>>`
          SELECT
            COUNT(*) FILTER (WHERE f.created_at >= ${from})::int AS current,
            COUNT(*) FILTER (WHERE f.created_at < ${from})::int AS previous
          FROM favorite_deals f
          JOIN deals d ON d.id = f.deal_id
          WHERE d.store_id = ${storeId}::uuid
            AND f.created_at >= ${previousFrom} AND f.created_at < ${to}`,
        this.prisma.$queryRaw<Array<{ total: number; current: number; previous: number }>>`
          SELECT
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE created_at >= ${from} AND created_at < ${to})::int AS current,
            COUNT(*) FILTER (WHERE created_at >= ${previousFrom} AND created_at < ${from})::int AS previous
          FROM followed_stores
          WHERE store_id = ${storeId}::uuid`,
        this.prisma.$queryRaw<Array<{ deal_id: string; event_type: string; count: number }>>`
          SELECT deal_id, event_type, COUNT(*)::int AS count
          FROM analytics_events
          WHERE store_id = ${storeId}::uuid
            AND deal_id IS NOT NULL
            AND created_at >= ${from} AND created_at < ${to}
            AND event_type IN (${Prisma.join(REPORT_EVENT_TYPES)})
          GROUP BY deal_id, event_type`,
        this.prisma.$queryRaw<Array<{ deal_id: string; count: number }>>`
          SELECT f.deal_id, COUNT(*)::int AS count
          FROM favorite_deals f
          JOIN deals d ON d.id = f.deal_id
          WHERE d.store_id = ${storeId}::uuid
            AND f.created_at >= ${from} AND f.created_at < ${to}
          GROUP BY f.deal_id`,
        this.prisma.$queryRaw<Array<{ weekday: number; hour: number; count: number }>>`
          SELECT
            EXTRACT(ISODOW FROM created_at AT TIME ZONE ${REPORT_TIME_ZONE})::int AS weekday,
            EXTRACT(HOUR FROM created_at AT TIME ZONE ${REPORT_TIME_ZONE})::int AS hour,
            COUNT(*)::int AS count
          FROM analytics_events
          WHERE store_id = ${storeId}::uuid
            AND created_at >= ${from} AND created_at < ${to}
            AND event_type IN (${Prisma.join(ACTIVITY_EVENT_TYPES)})
          GROUP BY 1, 2`,
        this.prisma.deal.findMany({
          where: {
            storeId,
            status: { in: ["active", "paused", "expired"] },
            endDate: { gte: new Date(`${dateOnly(from)}T00:00:00.000Z`) },
          },
          select: { id: true, title: true, status: true, startDate: true, endDate: true },
          orderBy: [{ endDate: "desc" }],
          take: MAX_REPORT_OFFERS,
        }),
        this.categoryComparison(storeId, store.categoryId, from, to),
        this.prisma.$queryRaw<Array<{ query: string; count: number }>>`
          SELECT metadata->>'query' AS query, COUNT(*)::int AS count
          FROM analytics_events
          WHERE event_type = 'SEARCH_ZERO_RESULT'
            AND created_at >= ${from} AND created_at < ${to}
            AND jsonb_typeof(metadata) = 'object'
            AND jsonb_typeof(metadata->'query') = 'string'
          GROUP BY 1
          HAVING COUNT(*) >= ${UNMET_SEARCH_MIN_COUNT}
          ORDER BY count DESC, query ASC
          LIMIT 10`,
      ]);

    const current = emptyMetrics();
    const previous = emptyMetrics();
    for (const row of eventRows) {
      applyEventCount(current, row.event_type, Number(row.current));
      applyEventCount(previous, row.event_type, Number(row.previous));
    }
    current.saves = Number(saveRows[0]?.current ?? 0);
    previous.saves = Number(saveRows[0]?.previous ?? 0);
    current.newFollowers = Number(followerRows[0]?.current ?? 0);
    previous.newFollowers = Number(followerRows[0]?.previous ?? 0);

    const perOffer = new Map<string, Omit<ReportOffer, "id" | "title" | "status" | "startDate" | "endDate">>();
    const blank = () => ({ impressions: 0, opens: 0, directions: 0, contacts: 0, saves: 0 });
    for (const row of offerEventRows) {
      const entry = perOffer.get(row.deal_id) ?? blank();
      const count = Number(row.count);
      if (row.event_type === EVENT.impression) entry.impressions += count;
      else if (row.event_type === EVENT.offerOpen) entry.opens += count;
      else if (row.event_type === EVENT.directions) entry.directions += count;
      else if (
        row.event_type === EVENT.whatsapp ||
        row.event_type === EVENT.call ||
        row.event_type === EVENT.share
      ) entry.contacts += count;
      perOffer.set(row.deal_id, entry);
    }
    for (const row of offerSaveRows) {
      const entry = perOffer.get(row.deal_id) ?? blank();
      entry.saves += Number(row.count);
      perOffer.set(row.deal_id, entry);
    }

    const reportOffers: ReportOffer[] = offers
      .map((offer) => ({
        id: offer.id,
        title: offer.title,
        status: offer.status,
        startDate: dateOnly(offer.startDate),
        endDate: dateOnly(offer.endDate),
        ...(perOffer.get(offer.id) ?? blank()),
      }))
      .sort((a, b) => offerScore(b) - offerScore(a) || b.endDate.localeCompare(a.endDate));
    const best = reportOffers.find((offer) => offerScore(offer) > 0);

    const byWeekday = Array.from({ length: 7 }, () => 0);
    const byHour = Array.from({ length: 24 }, () => 0);
    for (const row of activityRows) {
      const count = Number(row.count);
      const weekday = Number(row.weekday);
      const hour = Number(row.hour);
      if (weekday >= 1 && weekday <= 7) byWeekday[weekday - 1] += count;
      if (hour >= 0 && hour <= 23) byHour[hour] += count;
    }

    return {
      period: { days, from: from.toISOString(), to: to.toISOString() },
      current,
      previous,
      followersTotal: Number(followerRows[0]?.total ?? 0),
      offers: reportOffers,
      bestOfferId: best?.id ?? null,
      activity: { byWeekday, byHour },
      category: category ? { name: categoryRow?.nameAr ?? "", ...category } : null,
      unmetSearches: unmet.map((row) => ({ query: row.query, count: Number(row.count) })),
    };
  }

  async recordSelfReportedVisit(
    storeId: string,
    merchantUserId: string,
    offerId?: string,
  ): Promise<{ todayCount: number }> {
    if (offerId) {
      const offer = await this.prisma.deal.findFirst({
        where: { id: offerId, storeId },
        select: { id: true },
      });
      if (!offer) throw new NotFoundException();
    }
    await this.prisma.analyticsEvent.create({
      data: {
        eventType: SELF_REPORTED_VISIT,
        storeId,
        merchantUserId,
        dealId: offerId ?? null,
      },
    });
    return { todayCount: await this.todaySelfReportedVisits(storeId) };
  }

  /** Removes this merchant user's latest visit tap if it was made in the last 15 minutes. */
  async undoSelfReportedVisit(
    storeId: string,
    merchantUserId: string,
    now = new Date(),
  ): Promise<{ undone: boolean; todayCount: number }> {
    const latest = await this.prisma.analyticsEvent.findFirst({
      where: {
        storeId,
        merchantUserId,
        eventType: SELF_REPORTED_VISIT,
        createdAt: { gte: new Date(now.getTime() - UNDO_WINDOW_MS) },
      },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    if (latest) await this.prisma.analyticsEvent.delete({ where: { id: latest.id } });
    return { undone: Boolean(latest), todayCount: await this.todaySelfReportedVisits(storeId) };
  }

  async todaySelfReportedVisits(storeId: string): Promise<number> {
    const rows = await this.prisma.$queryRaw<Array<{ count: number }>>`
      SELECT COUNT(*)::int AS count
      FROM analytics_events
      WHERE store_id = ${storeId}::uuid
        AND event_type = ${SELF_REPORTED_VISIT}
        AND (created_at AT TIME ZONE ${REPORT_TIME_ZONE})::date
          = (now() AT TIME ZONE ${REPORT_TIME_ZONE})::date`;
    return Number(rows[0]?.count ?? 0);
  }

  private async categoryComparison(storeId: string, categoryId: string, from: Date, to: Date) {
    const days = Math.round((to.getTime() - from.getTime()) / DAY_MS);
    const key = `${categoryId}:${days}`;
    const cached = this.categoryCache.get(key);
    let rows: CategoryTotals;
    if (cached && cached.expiresAt > Date.now()) {
      rows = cached.rows;
    } else {
      let pending = this.categoryInFlight.get(key);
      if (!pending) {
        pending = this.categoryTotals(categoryId, from, to)
          .then((result) => {
            if (this.categoryCache.size >= CATEGORY_CACHE_MAX) this.categoryCache.clear();
            this.categoryCache.set(key, { expiresAt: Date.now() + CATEGORY_CACHE_TTL_MS, rows: result });
            return result;
          })
          .finally(() => this.categoryInFlight.delete(key));
        this.categoryInFlight.set(key, pending);
      }
      rows = await pending;
    }
    const others = rows.filter((row) => row.store_id !== storeId);
    if (others.length < MIN_STORES_FOR_COMPARISON) return null;
    const mine = rows.find((row) => row.store_id === storeId);
    const average = (pick: (row: CategoryTotals[number]) => number) =>
      Math.round(others.reduce((sum, row) => sum + Number(pick(row)), 0) / others.length);
    return {
      storesCompared: others.length,
      averageOpens: average((row) => row.opens),
      averageDirections: average((row) => row.directions),
      yourOpens: Number(mine?.opens ?? 0),
      yourDirections: Number(mine?.directions ?? 0),
    };
  }

  private categoryTotals(categoryId: string, from: Date, to: Date) {
    return this.prisma.$queryRaw<CategoryTotals>`
      SELECT s.id AS store_id,
        COUNT(e.id) FILTER (WHERE e.event_type IN (${EVENT.offerOpen}, ${EVENT.storeOpen}))::int AS opens,
        COUNT(e.id) FILTER (WHERE e.event_type = ${EVENT.directions})::int AS directions
      FROM stores s
      LEFT JOIN analytics_events e
        ON e.store_id = s.id
        AND e.created_at >= ${from} AND e.created_at < ${to}
        AND e.event_type IN (${EVENT.offerOpen}, ${EVENT.storeOpen}, ${EVENT.directions})
      WHERE s.category_id = ${categoryId}::uuid AND s.status = 'active'
      GROUP BY s.id`;
  }
}

function offerScore(offer: Pick<ReportOffer, "opens" | "directions" | "contacts" | "saves">) {
  // Actions that show more intent count more when choosing the best offer.
  return offer.opens + offer.saves * 2 + offer.directions * 3 + offer.contacts * 3;
}
