import { Injectable, NotFoundException } from "@nestjs/common";
import { AbuseProtectionService } from "../abuse-protection/abuse-protection.service";
import { PrismaService } from "../database/prisma.service";
import { PublicApiService } from "../public-api/public-api.service";

const offerDetailsOpen = "OFFER_DETAILS_OPEN";
const offerImpression = "OFFER_IMPRESSION";
const storeDetailsOpen = "STORE_DETAILS_OPEN";
const directionsClick = "DIRECTIONS_CLICK";
const searchZeroResult = "SEARCH_ZERO_RESULT";
export const CONTACT_EVENT_TYPES = {
  WHATSAPP: "WHATSAPP_CLICK",
  CALL: "CALL_CLICK",
  SHARE: "SHARE_CLICK",
} as const;
export type ContactChannel = keyof typeof CONTACT_EVENT_TYPES;
// The top 20 are shown; fetch more so ties at the cut-off sort the same way.
const ZERO_RESULT_CANDIDATES = 100;
const detailOpenEventTypes = [offerDetailsOpen, storeDetailsOpen];
const merchantPerformanceEventTypes = [...detailOpenEventTypes, directionsClick];
const adminPerformanceEventTypes = [...merchantPerformanceEventTypes, offerImpression];

export type MerchantPerformanceTotals = {
  offerDetailsOpens: number;
  storeDetailsOpens: number;
  directionsClicks: number;
};

export type AdminStoreAnalytics = MerchantPerformanceTotals & {
  offerImpressions: number;
  storeId: string;
  storeName: string;
};

export type AdminZeroResultSearch = {
  query: string;
  scope: "GENERAL" | "OFFERS" | "STORES";
  count: number;
};

@Injectable()
export class EngagementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly publicApi: PublicApiService,
    private readonly abuse: AbuseProtectionService,
  ) {}

  async recordOfferImpression(offerId: string, ipAddress?: string, sessionId?: string): Promise<void> {
    await this.abuse.assertEngagementEventAllowed("offer-impression", ipAddress, offerId, sessionId);
    const storeId = await this.publicApi.activeOfferStoreId(offerId);
    if (!storeId) throw new NotFoundException();
    await this.prisma.analyticsEvent.create({
      data: { eventType: offerImpression, dealId: offerId, storeId },
    });
  }

  async recordOfferDetailsOpen(
    offerId: string,
    ipAddress?: string,
    sessionId?: string,
  ): Promise<void> {
    await this.abuse.assertEngagementEventAllowed("offer-details-open", ipAddress, offerId, sessionId);
    const offer = await this.publicApi.offerDetail(offerId);
    const storeId = offer.store?.id;
    if (!storeId) throw new NotFoundException();
    await this.prisma.analyticsEvent.create({
      data: { eventType: offerDetailsOpen, dealId: offerId, storeId },
    });
  }

  async recordStoreDetailsOpen(
    storeId: string,
    ipAddress?: string,
    sessionId?: string,
  ): Promise<void> {
    await this.abuse.assertEngagementEventAllowed("store-details-open", ipAddress, storeId, sessionId);
    await this.publicApi.storeDetail(storeId);
    await this.prisma.analyticsEvent.create({
      data: { eventType: storeDetailsOpen, storeId },
    });
  }

  async recordOfferDirectionsClick(offerId: string, ipAddress?: string, sessionId?: string) {
    await this.abuse.assertEngagementEventAllowed("directions-click", ipAddress, offerId, sessionId);
    const offer = await this.publicApi.offerDetail(offerId);
    const storeId = offer.store?.id;
    if (!storeId) throw new NotFoundException();
    await this.prisma.analyticsEvent.create({
      data: { eventType: directionsClick, dealId: offerId, storeId },
    });
  }

  async recordStoreDirectionsClick(storeId: string, ipAddress?: string, sessionId?: string) {
    await this.abuse.assertEngagementEventAllowed("directions-click", ipAddress, storeId, sessionId);
    await this.publicApi.storeDetail(storeId);
    await this.prisma.analyticsEvent.create({
      data: { eventType: directionsClick, storeId },
    });
  }

  async recordOfferContactClick(
    offerId: string,
    channel: ContactChannel,
    ipAddress?: string,
    sessionId?: string,
  ): Promise<void> {
    await this.abuse.assertEngagementEventAllowed("contact-click", ipAddress, offerId, sessionId);
    const storeId = await this.publicApi.activeOfferStoreId(offerId);
    if (!storeId) throw new NotFoundException();
    await this.prisma.analyticsEvent.create({
      data: { eventType: CONTACT_EVENT_TYPES[channel], dealId: offerId, storeId },
    });
  }

  async recordStoreContactClick(
    storeId: string,
    channel: ContactChannel,
    ipAddress?: string,
    sessionId?: string,
  ): Promise<void> {
    await this.abuse.assertEngagementEventAllowed("contact-click", ipAddress, storeId, sessionId);
    await this.publicApi.storeDetail(storeId);
    await this.prisma.analyticsEvent.create({
      data: { eventType: CONTACT_EVENT_TYPES[channel], storeId },
    });
  }

  async recordSearchZeroResult(
    rawQuery: string,
    scope: "GENERAL" | "OFFERS" | "STORES",
    ipAddress?: string,
    sessionId?: string,
  ): Promise<void> {
    await this.abuse.assertEngagementEventAllowed("search-zero-result", ipAddress, undefined, sessionId);
    const query = this.publicApi.normalizeSearchForAnalytics(rawQuery).slice(0, 80);
    if (!query || this.isSensitiveSearchInput(query)) return;
    await this.prisma.analyticsEvent.create({
      data: { eventType: searchZeroResult, metadata: { query, scope } },
    });
  }

  async totalsForStore(storeId: string): Promise<MerchantPerformanceTotals> {
    const groups = await this.prisma.analyticsEvent.groupBy({
      by: ["eventType"],
      where: { storeId, eventType: { in: merchantPerformanceEventTypes } },
      _count: { _all: true },
    });
    const totals = new Map(
      groups.map((group) => [group.eventType, group._count._all]),
    );
    return {
      offerDetailsOpens: totals.get(offerDetailsOpen) ?? 0,
      storeDetailsOpens: totals.get(storeDetailsOpen) ?? 0,
      directionsClicks: totals.get(directionsClick) ?? 0,
    };
  }

  async adminAnalytics(): Promise<{
    summary: MerchantPerformanceTotals & { offerImpressions: number };
    stores: AdminStoreAnalytics[];
    zeroResultSearches: AdminZeroResultSearch[];
  }> {
    const [summaryGroups, storeGroups, zeroEvents] = await Promise.all([
      this.prisma.analyticsEvent.groupBy({
        by: ["eventType"],
        where: { eventType: { in: adminPerformanceEventTypes } },
        _count: { _all: true },
      }),
      this.prisma.analyticsEvent.groupBy({
        by: ["storeId", "eventType"],
        where: { storeId: { not: null }, eventType: { in: adminPerformanceEventTypes } },
        _count: { _all: true },
      }),
      // Counted in the database: loading every zero-result event into memory
      // grew without limit as searches accumulated.
      this.prisma.$queryRaw<Array<{ query: string; scope: string; count: number }>>`
        SELECT metadata->>'query' AS query, metadata->>'scope' AS scope, COUNT(*)::int AS count
        FROM analytics_events
        WHERE event_type = ${searchZeroResult}
          AND jsonb_typeof(metadata) = 'object'
          AND jsonb_typeof(metadata->'query') = 'string'
          AND metadata->>'scope' IN ('GENERAL', 'OFFERS', 'STORES')
        GROUP BY 1, 2
        ORDER BY count DESC
        LIMIT ${ZERO_RESULT_CANDIDATES}`,
    ]);
    const totals = new Map(summaryGroups.map((group) => [group.eventType, group._count._all]));
    const storeIds = [...new Set(storeGroups.flatMap((group) => group.storeId ? [group.storeId] : []))];
    const stores = await this.prisma.store.findMany({
      where: { id: { in: storeIds } },
      select: { id: true, nameAr: true },
    });
    const storeNames = new Map(stores.map((store) => [store.id, store.nameAr]));
    const storeMetrics = new Map<string, MerchantPerformanceTotals & { offerImpressions: number }>();
    for (const group of storeGroups) {
      if (!group.storeId) continue;
      const metrics = storeMetrics.get(group.storeId) ?? {
        offerImpressions: 0,
        offerDetailsOpens: 0,
        storeDetailsOpens: 0,
        directionsClicks: 0,
      };
      if (group.eventType === offerImpression) metrics.offerImpressions = group._count._all;
      if (group.eventType === offerDetailsOpen) metrics.offerDetailsOpens = group._count._all;
      if (group.eventType === storeDetailsOpen) metrics.storeDetailsOpens = group._count._all;
      if (group.eventType === directionsClick) metrics.directionsClicks = group._count._all;
      storeMetrics.set(group.storeId, metrics);
    }
    const zeroResults: AdminZeroResultSearch[] = zeroEvents.map((row) => ({
      query: row.query,
      scope: row.scope as AdminZeroResultSearch["scope"],
      count: Number(row.count),
    }));
    return {
      summary: {
        offerImpressions: totals.get(offerImpression) ?? 0,
        offerDetailsOpens: totals.get(offerDetailsOpen) ?? 0,
        storeDetailsOpens: totals.get(storeDetailsOpen) ?? 0,
        directionsClicks: totals.get(directionsClick) ?? 0,
      },
      stores: [...storeMetrics.entries()]
        .map(([storeId, metrics]) => ({ storeId, storeName: storeNames.get(storeId) ?? "غير متوفر", ...metrics }))
        .sort((a, b) => b.directionsClicks - a.directionsClicks || b.offerDetailsOpens - a.offerDetailsOpens || a.storeName.localeCompare(b.storeName, "ar")),
      zeroResultSearches: zeroResults
        .sort((a, b) => b.count - a.count || a.query.localeCompare(b.query, "ar"))
        .slice(0, 20),
    };
  }

  private isSensitiveSearchInput(query: string): boolean {
    return /@|:\/\/|(?:\+?\d[\s-]?){7,}|\d{9,}/u.test(query);
  }
}
