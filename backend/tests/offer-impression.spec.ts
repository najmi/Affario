import { NotFoundException, HttpException } from "@nestjs/common";
import { EngagementService } from "../src/engagement/engagement.service";
import { AbuseProtectionService } from "../src/abuse-protection/abuse-protection.service";
import { PublicApiService } from "../src/public-api/public-api.service";

function setup() {
  const prisma = {
    analyticsEvent: { create: jest.fn(), groupBy: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
    $queryRaw: jest.fn().mockResolvedValue([]),
    store: { findMany: jest.fn().mockResolvedValue([{ id: "store-a", nameAr: "A" }]) },
  };
  const publicApi = {
    activeOfferStoreId: jest.fn().mockResolvedValue("store-a"),
    offerDetail: jest.fn(),
  };
  const abuse = new AbuseProtectionService();
  return { prisma, publicApi, abuse, service: new EngagementService(prisma as never, publicApi as never, abuse) };
}

describe("qualified offer impressions", () => {
  it("persists only event and server-derived entity ids, without identity or metadata", async () => {
    const { service, prisma, publicApi } = setup();
    await service.recordOfferImpression("offer-a", "127.0.0.1");
    expect(publicApi.activeOfferStoreId).toHaveBeenCalledWith("offer-a");
    expect(publicApi.offerDetail).not.toHaveBeenCalled();
    expect(prisma.analyticsEvent.create).toHaveBeenCalledWith({
      data: { eventType: "OFFER_IMPRESSION", dealId: "offer-a", storeId: "store-a" },
    });
  });

  it("rejects unavailable and paused offers without storing impressions", async () => {
    const { service, prisma, publicApi } = setup();
    publicApi.activeOfferStoreId.mockResolvedValueOnce(null);
    await expect(service.recordOfferImpression("missing")).rejects.toBeInstanceOf(NotFoundException);
    publicApi.activeOfferStoreId.mockResolvedValueOnce(null);
    await expect(service.recordOfferImpression("paused")).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.analyticsEvent.create).not.toHaveBeenCalled();
  });

  it("limits impressions per offer from one IP without limiting other offers or opens", async () => {
    const { service, prisma, abuse } = setup();
    for (let i = 0; i < 30; i++) await abuse.assertEngagementEventAllowed("offer-impression", "same-ip", "offer-a");
    await expect(service.recordOfferImpression("offer-a", "same-ip")).rejects.toBeInstanceOf(HttpException);
    expect(prisma.analyticsEvent.create).not.toHaveBeenCalled();
    // Other phones behind the same carrier IP still count for other offers.
    await expect(service.recordOfferImpression("offer-b", "same-ip")).resolves.toBeUndefined();
    await expect(abuse.assertEngagementEventAllowed("offer-details-open", "same-ip", "offer-a")).resolves.toBeUndefined();
    await expect(abuse.assertEngagementEventAllowed("offer-impression", "another-ip", "offer-a")).resolves.toBeUndefined();
  });

  it("allows many phones behind one carrier IP, up to a per-IP ceiling", async () => {
    const { abuse } = setup();
    for (let i = 0; i < 600; i++) {
      await abuse.assertEngagementEventAllowed("offer-details-open", "carrier-ip", `offer-${i}`);
    }
    await expect(
      abuse.assertEngagementEventAllowed("offer-details-open", "carrier-ip", "offer-new"),
    ).rejects.toBeInstanceOf(HttpException);
  });

  it("includes impression-only stores in admin aggregates without returning CTR", async () => {
    const { service, prisma } = setup();
    prisma.analyticsEvent.groupBy
      .mockResolvedValueOnce([{ eventType: "OFFER_IMPRESSION", _count: { _all: 7 } }])
      .mockResolvedValueOnce([{ storeId: "store-a", eventType: "OFFER_IMPRESSION", _count: { _all: 7 } }]);
    const result = await service.adminAnalytics();
    expect(result.summary).toEqual({ offerImpressions: 7, offerDetailsOpens: 0, storeDetailsOpens: 0, directionsClicks: 0 });
    expect(result.stores).toEqual([{ storeId: "store-a", storeName: "A", ...result.summary }]);
    expect(prisma.analyticsEvent.groupBy.mock.calls[0][0].where.eventType.in).toContain("OFFER_IMPRESSION");
  });

  it("keeps merchant counts scoped and excludes impressions from the response and query", async () => {
    const { service, prisma } = setup();
    prisma.analyticsEvent.groupBy.mockResolvedValue([{ eventType: "OFFER_DETAILS_OPEN", _count: { _all: 2 } }]);
    expect(await service.totalsForStore("assigned-store")).toEqual({ offerDetailsOpens: 2, storeDetailsOpens: 0, directionsClicks: 0 });
    const query = prisma.analyticsEvent.groupBy.mock.calls[0][0];
    expect(query.where.storeId).toBe("assigned-store");
    expect(query.where.eventType.in).not.toContain("OFFER_IMPRESSION");
  });
});

describe("lightweight offer impression eligibility", () => {
  const now = new Date("2026-11-12T14:30:00.000Z");
  const publicationDate = new Date("2026-11-12T00:00:00.000Z");

  type OfferFixture = {
    id: string;
    storeId: string;
    status: string;
    startDate: Date;
    endDate: Date;
    scope: "store" | "branch";
    branchId: string | null;
    store: { status: string };
    category: { status: string };
    branch: { status: string } | null;
  };

  function createService(fixture: OfferFixture) {
    const prisma = {
      deal: {
        findFirst: jest.fn().mockImplementation(async ({ where }) => {
          const relationStatus = (filter: unknown) =>
            (filter as { status?: string } | undefined)?.status;
          const scopeMatches = (where.OR as Array<Record<string, unknown>>).some(
            (alternative) =>
              (alternative.scope === undefined || alternative.scope === fixture.scope) &&
              (alternative.branchId === undefined || alternative.branchId === fixture.branchId) &&
              (alternative.branch === undefined ||
                relationStatus(alternative.branch) === fixture.branch?.status),
          );
          const matches =
            where.id === fixture.id &&
            where.status === fixture.status &&
            fixture.startDate <= where.startDate.lte &&
            fixture.endDate >= where.endDate.gte &&
            relationStatus(where.store) === fixture.store.status &&
            relationStatus(where.category) === fixture.category.status &&
            scopeMatches;
          return matches ? { storeId: fixture.storeId } : null;
        }),
      },
    };
    const publishing = {
      publishingDate: jest.fn().mockReturnValue("2026-11-12"),
      publishableWhere: jest.fn(),
      markExpiredOffers: jest.fn(), markExpiredOffersForPublicRead: jest.fn(),
    };
    const media = {
      storeMediaUrls: jest.fn(),
      storeMediaUrlsBatch: jest.fn(),
    };
    const service = new PublicApiService(
      prisma as never,
      publishing as never,
      {} as never,
      media as never,
    );
    return { media, prisma, publishing, service };
  }

  function fixture(overrides: Partial<OfferFixture> = {}): OfferFixture {
    return {
      id: "offer-a",
      storeId: "store-a",
      status: "active",
      startDate: new Date("2026-11-01T00:00:00.000Z"),
      endDate: new Date("2026-11-30T00:00:00.000Z"),
      scope: "store",
      branchId: null,
      store: { status: "active" },
      category: { status: "active" },
      branch: null,
      ...overrides,
    };
  }

  it("accepts an eligible store-scoped offer with one relation-filtered query", async () => {
    const { media, prisma, publishing, service } = createService(fixture());

    await expect(service.activeOfferStoreId("offer-a", now)).resolves.toBe("store-a");
    expect(prisma.deal.findFirst).toHaveBeenCalledWith({
      where: {
        id: "offer-a",
        status: "active",
        startDate: { lte: publicationDate },
        endDate: { gte: publicationDate },
        store: { status: "active" },
        category: { status: "active" },
        OR: [
          { scope: "store", branchId: null },
          { scope: "branch", branch: { status: "active" } },
        ],
      },
      select: { storeId: true },
    });
    expect(publishing.publishingDate).toHaveBeenCalledWith(now);
    expect(publishing.publishableWhere).not.toHaveBeenCalled();
    expect(publishing.markExpiredOffers).not.toHaveBeenCalled();
    expect(publishing.markExpiredOffersForPublicRead).not.toHaveBeenCalled();
    expect(media.storeMediaUrls).not.toHaveBeenCalled();
    expect(media.storeMediaUrlsBatch).not.toHaveBeenCalled();
  });

  it("accepts an eligible branch-scoped offer with an active branch", async () => {
    const { service } = createService(fixture({
      scope: "branch",
      branchId: "branch-a",
      branch: { status: "active" },
    }));

    await expect(service.activeOfferStoreId("offer-a", now)).resolves.toBe("store-a");
  });

  it.each([
    ["inactive offer", { status: "paused" }],
    ["inactive store", { store: { status: "inactive" } }],
    ["inactive category", { category: { status: "inactive" } }],
    ["inactive branch", {
      scope: "branch" as const,
      branchId: "branch-a",
      branch: { status: "inactive" },
    }],
    ["not started", { startDate: new Date("2026-11-13T00:00:00.000Z") }],
    ["expired", { endDate: new Date("2026-11-11T00:00:00.000Z") }],
  ])("rejects an otherwise active offer with %s", async (_case, overrides) => {
    const { service } = createService(fixture(overrides));

    await expect(service.activeOfferStoreId("offer-a", now)).resolves.toBeNull();
  });
});
