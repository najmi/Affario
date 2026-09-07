import { UsersService } from "../src/users/users.service";

const user = { id: "user-1", type: "user", role: "user" };

function createService(input: {
  offers: Record<string, unknown | null>;
  stores: Record<string, unknown | null>;
}) {
  const prisma = {
    favoriteDeal: {
      findMany: jest.fn().mockResolvedValue([
        { dealId: "active-offer" },
        { dealId: "paused-offer" },
        { dealId: "pending-offer" },
        { dealId: "expired-offer" },
        { dealId: "missing-offer" },
      ]),
    },
    followedStore: {
      findMany: jest.fn().mockResolvedValue([
        { storeId: "active-store" },
        { storeId: "inactive-store" },
        { storeId: "missing-store" },
      ]),
    },
  };
  const publicApi = {
    favoriteOffer: jest.fn(async (id: string) => input.offers[id] ?? null),
    favoriteStore: jest.fn(async (id: string) => input.stores[id] ?? null),
  };
  const service = new UsersService(
    prisma as never,
    {} as never,
    publicApi as never,
    {} as never,
    {} as never,
  );
  return { service, publicApi };
}

describe("UsersService saved availability", () => {
  it("retains active, paused, pending, and expired favorites without exposing pending content", async () => {
    const active = { id: "active-offer", status: "active", title: "عرض نشط" };
    const paused = {
      id: "paused-offer",
      status: "paused",
      title: "عرض متوقف",
      pauseReason: "BACK_SOON",
    };
    const pending = { id: "pending-offer", status: "unavailable" };
    const expired = { id: "expired-offer", status: "expired" };
    const { service, publicApi } = createService({
      offers: {
        "active-offer": active,
        "paused-offer": paused,
        "pending-offer": pending,
        "expired-offer": expired,
      },
      stores: {},
    });

    await expect(service.favoriteOffers(user as never)).resolves.toEqual([
      active,
      paused,
      pending,
      expired,
    ]);
    expect(pending).not.toHaveProperty("title");
    expect(pending).not.toHaveProperty("description");
    expect(publicApi.favoriteOffer).toHaveBeenCalledTimes(5);
  });

  it("returns the same favorite relationship as active again after reactivation", async () => {
    const { service, publicApi } = createService({
      offers: { "active-offer": { id: "active-offer", status: "active" } },
      stores: {},
    });

    await service.favoriteOffers(user as never);
    expect(publicApi.favoriteOffer).toHaveBeenCalledWith("active-offer");
  });

  it("retains inactive saved stores, omits missing stores, and keeps active stores normal", async () => {
    const active = {
      id: "active-store",
      nameAr: "متجر نشط",
      activeOfferCount: 2,
    };
    const inactive = {
      id: "inactive-store",
      nameAr: "متجر متوقف",
      availabilityStatus: "unavailable",
      activeOfferCount: 0,
    };
    const { service, publicApi } = createService({
      offers: {},
      stores: { "active-store": active, "inactive-store": inactive },
    });

    await expect(service.favoriteStores(user as never)).resolves.toEqual([
      active,
      inactive,
    ]);
    expect(inactive.activeOfferCount).toBe(0);
    expect(publicApi.favoriteStore).toHaveBeenCalledTimes(3);
  });
});
