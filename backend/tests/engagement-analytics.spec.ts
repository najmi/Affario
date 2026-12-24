import { NotFoundException } from "@nestjs/common";
import { EngagementService } from "../src/engagement/engagement.service";
import { MerchantApiService } from "../src/merchant/merchant-api.service";

describe("EngagementService", () => {
  const analyticsEvent = {
    create: jest.fn(),
    groupBy: jest.fn(),
    findMany: jest.fn(),
  };
  const store = { findMany: jest.fn() };
  const queryRaw = jest.fn();
  const publicApi = {
    offerDetail: jest.fn(),
    storeDetail: jest.fn(),
    normalizeSearchForAnalytics: jest.fn((value: string) => value.trim()),
  };
  const abuse = { assertEngagementEventAllowed: jest.fn() };
  const service = new EngagementService(
    { analyticsEvent, store, $queryRaw: queryRaw } as never,
    publicApi as never,
    abuse as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("persists an offer details open with its server-derived store", async () => {
    publicApi.offerDetail.mockResolvedValue({ store: { id: "store-a" } });

    await service.recordOfferDetailsOpen("offer-a", "127.0.0.1");

    expect(analyticsEvent.create).toHaveBeenCalledWith({
      data: {
        eventType: "OFFER_DETAILS_OPEN",
        dealId: "offer-a",
        storeId: "store-a",
      },
    });
    expect(abuse.assertEngagementEventAllowed).toHaveBeenCalledWith(
      "offer-details-open",
      "127.0.0.1",
      "offer-a",
      undefined,
    );
  });

  it("persists a store details open without an offer id", async () => {
    publicApi.storeDetail.mockResolvedValue({ id: "store-a" });

    await service.recordStoreDetailsOpen("store-a");

    expect(analyticsEvent.create).toHaveBeenCalledWith({
      data: { eventType: "STORE_DETAILS_OPEN", storeId: "store-a" },
    });
    expect(abuse.assertEngagementEventAllowed).toHaveBeenCalledWith(
      "store-details-open",
      undefined,
      "store-a",
      undefined,
    );
  });

  it("does not persist an event for invalid public offer or store details", async () => {
    publicApi.offerDetail.mockRejectedValue(new NotFoundException());
    await expect(
      service.recordOfferDetailsOpen("missing-offer"),
    ).rejects.toBeInstanceOf(NotFoundException);
    publicApi.storeDetail.mockRejectedValue(new NotFoundException());
    await expect(
      service.recordStoreDetailsOpen("missing-store"),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(analyticsEvent.create).not.toHaveBeenCalled();
  });

  it("records valid directions clicks with the server-derived offer store", async () => {
    publicApi.offerDetail.mockResolvedValue({ store: { id: "store-a" } });

    await service.recordOfferDirectionsClick("offer-a");

    expect(analyticsEvent.create).toHaveBeenCalledWith({
      data: {
        eventType: "DIRECTIONS_CLICK",
        dealId: "offer-a",
        storeId: "store-a",
      },
    });
  });

  it("records only safe normalized zero-result search metadata", async () => {
    await service.recordSearchZeroResult("  قهوة مختصة  ", "GENERAL");

    expect(analyticsEvent.create).toHaveBeenCalledWith({
      data: {
        eventType: "SEARCH_ZERO_RESULT",
        metadata: { query: "قهوة مختصة", scope: "GENERAL" },
      },
    });
    expect(abuse.assertEngagementEventAllowed).toHaveBeenCalledWith(
      "search-zero-result",
      undefined,
      undefined,
      undefined,
    );
    analyticsEvent.create.mockClear();
    await service.recordSearchZeroResult("name@example.com", "GENERAL");
    expect(analyticsEvent.create).not.toHaveBeenCalled();
  });

  it("aggregates approved event types for one store, including directions", async () => {
    analyticsEvent.groupBy.mockResolvedValue([
      { eventType: "OFFER_DETAILS_OPEN", _count: { _all: 5 } },
      { eventType: "STORE_DETAILS_OPEN", _count: { _all: 4 } },
      { eventType: "DIRECTIONS_CLICK", _count: { _all: 3 } },
    ]);

    await expect(service.totalsForStore("store-a")).resolves.toEqual({
      offerDetailsOpens: 5,
      storeDetailsOpens: 4,
      directionsClicks: 3,
    });
    expect(analyticsEvent.groupBy).toHaveBeenCalledWith({
      by: ["eventType"],
      where: {
        storeId: "store-a",
        eventType: {
          in: ["OFFER_DETAILS_OPEN", "STORE_DETAILS_OPEN", "DIRECTIONS_CLICK"],
        },
      },
      _count: { _all: true },
    });
  });

  it("returns only truthful aggregate analytics for Admin", async () => {
    analyticsEvent.groupBy
      .mockResolvedValueOnce([
        { eventType: "OFFER_DETAILS_OPEN", _count: { _all: 5 } },
        { eventType: "STORE_DETAILS_OPEN", _count: { _all: 4 } },
        { eventType: "DIRECTIONS_CLICK", _count: { _all: 3 } },
      ])
      .mockResolvedValueOnce([
        {
          storeId: "store-a",
          eventType: "OFFER_DETAILS_OPEN",
          _count: { _all: 5 },
        },
      ]);
    queryRaw.mockResolvedValue([{ query: "قهوة", scope: "GENERAL", count: 2 }]);
    store.findMany.mockResolvedValue([{ id: "store-a", nameAr: "متجر أ" }]);

    await expect(service.adminAnalytics()).resolves.toEqual({
      summary: {
        offerImpressions: 0,
        offerDetailsOpens: 5,
        storeDetailsOpens: 4,
        directionsClicks: 3,
      },
      stores: [
        {
          storeId: "store-a",
          storeName: "متجر أ",
          offerImpressions: 0,
          offerDetailsOpens: 5,
          storeDetailsOpens: 0,
          directionsClicks: 0,
        },
      ],
      zeroResultSearches: [{ query: "قهوة", scope: "GENERAL", count: 2 }],
    });
  });
});

describe("MerchantApiService performance scope", () => {
  it("uses only the authenticated merchant assignment store", async () => {
    const totalsForStore = jest.fn().mockResolvedValue({
      offerDetailsOpens: 5,
      storeDetailsOpens: 4,
      directionsClicks: 3,
    });
    const merchantUserStore = {
      findFirst: jest.fn().mockResolvedValue({
        merchantUserId: "merchant-a",
        storeId: "store-a",
        role: "owner",
      }),
    };
    const service = new MerchantApiService(
      { merchantUserStore } as never,
      {} as never,
      {} as never,
      {} as never,
      { totalsForStore } as never,
      {} as never,
    );

    await expect(
      service.performance({
        id: "merchant-a",
        type: "merchant",
        role: "merchant_owner",
      } as never),
    ).resolves.toEqual({
      offerDetailsOpens: 5,
      storeDetailsOpens: 4,
      directionsClicks: 3,
    });
    expect(totalsForStore).toHaveBeenCalledWith("store-a");
  });
});
