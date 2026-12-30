import { BadRequestException, NotFoundException } from "@nestjs/common";
import { EngagementService } from "../src/engagement/engagement.service";
import {
  MerchantReportService,
  parseReportPeriod,
} from "../src/engagement/merchant-report.service";

type Rows = Array<Record<string, unknown>>;

function sqlText(strings: TemplateStringsArray | { strings?: string[] }): string {
  const parts = Array.isArray(strings) ? strings : (strings as { strings?: string[] }).strings ?? [];
  return parts.join("?");
}

function buildPrisma(rowsFor: (sql: string) => Rows) {
  const queryRaw = jest.fn((strings: TemplateStringsArray) => Promise.resolve(rowsFor(sqlText(strings))));
  return {
    $queryRaw: queryRaw,
    store: { findUnique: jest.fn().mockResolvedValue({ id: "store-a", categoryId: "cat-1" }) },
    category: { findUnique: jest.fn().mockResolvedValue({ nameAr: "مطاعم" }) },
    deal: {
      findMany: jest.fn().mockResolvedValue([
        { id: "offer-1", title: "عرض الغداء", status: "active", startDate: new Date("2026-12-01"), endDate: new Date("2027-01-10") },
        { id: "offer-2", title: "عرض الحلويات", status: "active", startDate: new Date("2026-12-01"), endDate: new Date("2027-01-20") },
      ]),
      findFirst: jest.fn(),
    },
    analyticsEvent: { create: jest.fn(), findFirst: jest.fn(), delete: jest.fn() },
  };
}

const defaultRows = (sql: string): Rows => {
  if (sql.includes("FROM favorite_deals") && sql.includes("GROUP BY f.deal_id")) {
    return [{ deal_id: "offer-2", count: 4 }];
  }
  if (sql.includes("FROM favorite_deals")) return [{ current: 4, previous: 1 }];
  if (sql.includes("FROM followed_stores")) return [{ total: 40, current: 6, previous: 2 }];
  if (sql.includes("GROUP BY deal_id, event_type")) {
    return [
      { deal_id: "offer-1", event_type: "OFFER_DETAILS_OPEN", count: 30 },
      { deal_id: "offer-2", event_type: "OFFER_DETAILS_OPEN", count: 10 },
      { deal_id: "offer-2", event_type: "DIRECTIONS_CLICK", count: 8 },
      { deal_id: "offer-2", event_type: "WHATSAPP_CLICK", count: 3 },
    ];
  }
  if (sql.includes("ISODOW")) {
    return [
      { weekday: 5, hour: 20, count: 7 },
      { weekday: 6, hour: 13, count: 2 },
    ];
  }
  if (sql.includes("FROM stores s")) {
    return [
      { store_id: "store-a", opens: 40, directions: 8 },
      { store_id: "store-b", opens: 10, directions: 1 },
      { store_id: "store-c", opens: 20, directions: 2 },
      { store_id: "store-d", opens: 30, directions: 3 },
    ];
  }
  if (sql.includes("SEARCH_ZERO_RESULT")) return [{ query: "بيتزا", count: 5 }];
  if (sql.includes("GROUP BY event_type")) {
    return [
      { event_type: "OFFER_IMPRESSION", current: 500, previous: 300 },
      { event_type: "OFFER_DETAILS_OPEN", current: 40, previous: 20 },
      { event_type: "DIRECTIONS_CLICK", current: 8, previous: 2 },
      { event_type: "WHATSAPP_CLICK", current: 3, previous: 0 },
      { event_type: "VISIT_SELF_REPORT", current: 5, previous: 1 },
    ];
  }
  return [];
};

describe("MerchantReportService", () => {
  it("combines events, saves and followers for this and the previous period", async () => {
    const prisma = buildPrisma(defaultRows);
    const service = new MerchantReportService(prisma as never);

    const report = await service.report("store-a", 30, new Date("2026-12-24T12:00:00Z"));

    expect(report.period.days).toBe(30);
    expect(report.current).toMatchObject({
      impressions: 500,
      offerOpens: 40,
      directions: 8,
      whatsapp: 3,
      saves: 4,
      newFollowers: 6,
      reportedVisits: 5,
    });
    expect(report.previous).toMatchObject({ impressions: 300, saves: 1, newFollowers: 2, reportedVisits: 1 });
    expect(report.followersTotal).toBe(40);
  });

  it("ranks the offer with stronger intent as the best one", async () => {
    const service = new MerchantReportService(buildPrisma(defaultRows) as never);

    const report = await service.report("store-a", 30);

    // offer-2 has fewer opens but directions, WhatsApp and saves.
    expect(report.bestOfferId).toBe("offer-2");
    expect(report.offers[0]).toMatchObject({ id: "offer-2", opens: 10, directions: 8, contacts: 3, saves: 4 });
  });

  it("buckets activity by Tripoli weekday and hour", async () => {
    const service = new MerchantReportService(buildPrisma(defaultRows) as never);

    const report = await service.report("store-a", 7);

    expect(report.activity.byWeekday).toEqual([0, 0, 0, 0, 7, 2, 0]);
    expect(report.activity.byHour[20]).toBe(7);
    expect(report.activity.byHour[13]).toBe(2);
  });

  it("compares with the category average excluding the store itself", async () => {
    const service = new MerchantReportService(buildPrisma(defaultRows) as never);

    const report = await service.report("store-a", 30);

    expect(report.category).toEqual({
      name: "مطاعم",
      storesCompared: 3,
      averageOpens: 20,
      averageDirections: 2,
      yourOpens: 40,
      yourDirections: 8,
    });
    expect(report.unmetSearches).toEqual([{ query: "بيتزا", count: 5 }]);
  });

  it("hides the comparison when the category has too few other stores", async () => {
    const prisma = buildPrisma((sql) =>
      sql.includes("FROM stores s")
        ? [{ store_id: "store-a", opens: 4, directions: 1 }, { store_id: "store-b", opens: 2, directions: 0 }]
        : defaultRows(sql),
    );
    const service = new MerchantReportService(prisma as never);

    expect((await service.report("store-a", 30)).category).toBeNull();
  });

  it("reuses category totals across stores of the same category", async () => {
    const prisma = buildPrisma(defaultRows);
    const service = new MerchantReportService(prisma as never);

    await service.report("store-a", 30);
    await service.report("store-a", 30);

    const categoryQueries = prisma.$queryRaw.mock.calls.filter(([strings]) =>
      sqlText(strings as TemplateStringsArray).includes("FROM stores s"),
    );
    expect(categoryQueries).toHaveLength(1);
  });

  it("runs the category query once when several reports open at the same time", async () => {
    const prisma = buildPrisma(defaultRows);
    const service = new MerchantReportService(prisma as never);

    await Promise.all([
      service.report("store-a", 30),
      service.report("store-a", 30),
      service.report("store-a", 30),
    ]);

    const categoryQueries = prisma.$queryRaw.mock.calls.filter(([strings]) =>
      sqlText(strings as TemplateStringsArray).includes("FROM stores s"),
    );
    expect(categoryQueries).toHaveLength(1);
  });

  it("accepts only 7, 30 or 90 day periods", () => {
    expect(parseReportPeriod(undefined)).toBe(30);
    expect(parseReportPeriod("7")).toBe(7);
    expect(parseReportPeriod("90")).toBe(90);
    expect(() => parseReportPeriod("5")).toThrow(BadRequestException);
  });

  it("refuses a reported visit for another store's offer", async () => {
    const prisma = buildPrisma(defaultRows);
    prisma.deal.findFirst.mockResolvedValue(null);
    const service = new MerchantReportService(prisma as never);

    await expect(service.recordSelfReportedVisit("store-a", "merchant-1", "offer-x")).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.analyticsEvent.create).not.toHaveBeenCalled();
  });

  it("records a visit and undoes only a recent one by the same merchant user", async () => {
    const prisma = buildPrisma((sql) => (sql.includes("VISIT_SELF_REPORT") || sql.includes("event_type =") ? [{ count: 2 }] : []));
    const service = new MerchantReportService(prisma as never);

    await expect(service.recordSelfReportedVisit("store-a", "merchant-1")).resolves.toEqual({ todayCount: 2 });
    expect(prisma.analyticsEvent.create).toHaveBeenCalledWith({
      data: { eventType: "VISIT_SELF_REPORT", storeId: "store-a", merchantUserId: "merchant-1", dealId: null },
    });

    prisma.analyticsEvent.findFirst.mockResolvedValue({ id: "event-9" });
    const now = new Date("2026-12-24T12:00:00Z");
    await expect(service.undoSelfReportedVisit("store-a", "merchant-1", now)).resolves.toMatchObject({ undone: true });
    expect(prisma.analyticsEvent.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          merchantUserId: "merchant-1",
          createdAt: { gte: new Date("2026-12-24T11:45:00Z") },
        }),
      }),
    );
    expect(prisma.analyticsEvent.delete).toHaveBeenCalledWith({ where: { id: "event-9" } });
  });
});

describe("EngagementService contact taps", () => {
  const analyticsEvent = { create: jest.fn() };
  const publicApi = {
    activeOfferStoreId: jest.fn(),
    storeDetail: jest.fn(),
  };
  const abuse = { assertEngagementEventAllowed: jest.fn() };
  const service = new EngagementService({ analyticsEvent } as never, publicApi as never, abuse as never);

  beforeEach(() => jest.clearAllMocks());

  it("records a WhatsApp tap on a live offer with its store", async () => {
    publicApi.activeOfferStoreId.mockResolvedValue("store-a");

    await service.recordOfferContactClick("offer-a", "WHATSAPP", "10.0.0.1");

    expect(abuse.assertEngagementEventAllowed).toHaveBeenCalledWith("contact-click", "10.0.0.1", "offer-a", undefined);
    expect(analyticsEvent.create).toHaveBeenCalledWith({
      data: { eventType: "WHATSAPP_CLICK", dealId: "offer-a", storeId: "store-a" },
    });
  });

  it("refuses a tap on an offer that is not live", async () => {
    publicApi.activeOfferStoreId.mockResolvedValue(null);

    await expect(service.recordOfferContactClick("offer-a", "CALL")).rejects.toBeInstanceOf(NotFoundException);
    expect(analyticsEvent.create).not.toHaveBeenCalled();
  });

  it("records a share tap on a store page", async () => {
    publicApi.storeDetail.mockResolvedValue({ id: "store-a" });

    await service.recordStoreContactClick("store-a", "SHARE");

    expect(analyticsEvent.create).toHaveBeenCalledWith({ data: { eventType: "SHARE_CLICK", storeId: "store-a" } });
  });
});
