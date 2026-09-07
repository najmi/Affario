import "reflect-metadata";

import { PublicSearchCategoryAvailabilityQueryDto } from "../src/public-api/dto/public-query.dto";
import { PublicApiService } from "../src/public-api/public-api.service";

describe("public search category availability", () => {
  it("combines existing offer and distinct-store facets in canonical category order", async () => {
    const categories = [
      { id: "category-a", nameAr: "أ", sortOrder: 1 },
      { id: "category-b", nameAr: "ب", sortOrder: 2 },
      { id: "category-c", nameAr: "ج", sortOrder: 3 },
    ];
    const service = new PublicApiService(
      {
        category: { findMany: jest.fn().mockResolvedValue(categories) },
      } as never,
      { markExpiredOffers: jest.fn().mockResolvedValue(undefined) } as never,
      {} as never,
      {} as never,
    );
    jest.spyOn(service as any, "assertLocation").mockResolvedValue(undefined);
    jest.spyOn(service, "listOffers").mockResolvedValue({
      facets: {
        categories: [{ id: "category-a", count: 2 }],
        areas: [{ id: "area-x", count: 2 }],
      },
    } as never);
    jest.spyOn(service, "listStores").mockResolvedValue({
      facets: {
        categories: [{ id: "category-b", count: 1 }],
        areas: [
          { id: "area-x", count: 1 },
          { id: "area-y", count: 0 },
        ],
      },
    } as never);

    await expect(
      service.searchCategoryAvailability(
        Object.assign(new PublicSearchCategoryAvailabilityQueryDto(), {
          cityId: "00000000-0000-4000-8003-000000000001",
        }),
      ),
    ).resolves.toEqual({
      categories: [
        { categoryId: "category-a", offerCount: 2, storeCount: 0 },
        { categoryId: "category-b", offerCount: 0, storeCount: 1 },
        { categoryId: "category-c", offerCount: 0, storeCount: 0 },
      ],
      areas: [
        { areaId: "area-x", offerCount: 2, storeCount: 1 },
        { areaId: "area-y", offerCount: 0, storeCount: 0 },
      ],
    });
  });

  it("uses the existing nearby Offer and Store paths for coordinate context", async () => {
    const service = new PublicApiService(
      { category: { findMany: jest.fn().mockResolvedValue([]) } } as never,
      {} as never,
      {} as never,
      {} as never,
    );
    jest.spyOn(service as any, "assertLocation").mockResolvedValue(undefined);
    const offers = jest
      .spyOn(service, "listOffers")
      .mockResolvedValue({ facets: { categories: [], areas: [] } } as never);
    const stores = jest
      .spyOn(service, "listStores")
      .mockResolvedValue({ facets: { categories: [], areas: [] } } as never);

    await service.searchCategoryAvailability(
      Object.assign(new PublicSearchCategoryAvailabilityQueryDto(), {
        lat: 32.8872,
        lng: 13.1913,
      }),
    );

    expect(offers).toHaveBeenCalledWith(
      expect.objectContaining({ nearby: true }),
    );
    expect(stores).toHaveBeenCalledWith(
      expect.objectContaining({ lat: 32.8872, lng: 13.1913 }),
    );
  });

  it("preserves query, explicit category, and area context for both facet paths", async () => {
    const service = new PublicApiService(
      { category: { findMany: jest.fn().mockResolvedValue([]) } } as never,
      {} as never,
      {} as never,
      {} as never,
    );
    jest.spyOn(service as any, "assertLocation").mockResolvedValue(undefined);
    const offers = jest
      .spyOn(service, "listOffers")
      .mockResolvedValue({ facets: { categories: [], areas: [] } } as never);
    const stores = jest
      .spyOn(service, "listStores")
      .mockResolvedValue({ facets: { categories: [], areas: [] } } as never);

    await service.searchCategoryAvailability(
      Object.assign(new PublicSearchCategoryAvailabilityQueryDto(), {
        q: "قهوة",
        categoryId: "00000000-0000-4000-8001-000000000001",
        cityId: "00000000-0000-4000-8003-000000000001",
        areaId: "00000000-0000-4000-8004-000000000001",
      }),
    );

    const expected = expect.objectContaining({
      q: "قهوة",
      categoryId: "00000000-0000-4000-8001-000000000001",
      cityId: "00000000-0000-4000-8003-000000000001",
      areaId: "00000000-0000-4000-8004-000000000001",
    });
    expect(offers).toHaveBeenCalledWith(expected);
    expect(stores).toHaveBeenCalledWith(expected);
  });
});
