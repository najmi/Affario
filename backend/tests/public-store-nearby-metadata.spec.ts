import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PublicStoresQueryDto } from '../src/public-api/dto/public-query.dto';
import { PublicApiService } from '../src/public-api/public-api.service';

const stores = [
  { id: 'store-b', nameAr: 'Store B' },
  { id: 'store-a', nameAr: 'Store A' },
  { id: 'store-without-branch', nameAr: 'Store without branch' },
];

function createService(nearbyPage: unknown[] = []) {
  const storeFindMany = jest.fn().mockResolvedValue(stores);
  const queryRaw = jest.fn().mockResolvedValue(nearbyPage);
  const service = new PublicApiService(
    {
      store: { count: jest.fn().mockResolvedValue(stores.length), findMany: storeFindMany },
      branch: { findMany: jest.fn() },
      $queryRaw: queryRaw,
    } as never,
    { markExpiredOffers: jest.fn().mockResolvedValue(undefined), markExpiredOffersForPublicRead: jest.fn().mockResolvedValue(undefined) } as never,
    {} as never,
    {} as never,
  );
  jest.spyOn(service as any, 'assertLocation').mockResolvedValue(undefined);
  jest.spyOn(service as any, 'qualifyingStoreIds').mockResolvedValue(
    stores.map((store) => store.id),
  );
  jest.spyOn(service as any, 'storeFacets').mockResolvedValue({});
  jest.spyOn(service as any, 'storeSummaries').mockImplementation(
    async (...args: unknown[]) => {
      const [summaries, contexts] = args as [
        Array<{ id: string; nameAr: string }>,
        Map<string, { nearbyBranch?: Record<string, unknown> }>,
      ];
      return summaries.map((summary) => {
        const nearby = contexts.get(summary.id)?.nearbyBranch;
        return {
          id: summary.id,
          nameAr: summary.nameAr,
          ...(nearby && {
            nearestBranchId: nearby.branchId,
            nearestBranchName: nearby.branchName,
            nearestBranchAreaName: nearby.branchAreaName,
            nearestBranchAddress: nearby.branchAddress,
            distanceKm: nearby.distanceKm,
          }),
        };
      });
    },
  );
  return { queryRaw, service };
}

function query(coordinates: Partial<Pick<PublicStoresQueryDto, 'lat' | 'lng'>> = {}) {
  return Object.assign(new PublicStoresQueryDto(), { page: 1, limit: 20, ...coordinates });
}

describe('public store nearby metadata', () => {
  it('preserves existing list behavior and skips nearest lookup without coordinates', async () => {
    const { queryRaw, service } = createService();

    const result = await service.listStores(query());

    expect(queryRaw).not.toHaveBeenCalled();
    expect(result.items).toEqual(stores);
  });

  it('adds nearest branch metadata once for the full ordered store result', async () => {
    const { queryRaw, service } = createService([
      {
        id: 'store-b',
        branchId: 'branch-b',
        branchName: 'Branch B',
        branchAreaId: 'area-b',
        branchAreaName: 'Area B',
        branchAddress: 'Address B',
        distanceKm: 0.1,
      },
      {
        id: 'store-a',
        branchId: 'branch-a',
        branchName: 'Branch A',
        branchAreaId: 'area-a',
        branchAreaName: 'Area A',
        branchAddress: 'Address A',
        distanceKm: 0.3,
      },
    ]);

    const result = await service.listStores(query({ lat: 32.8872, lng: 13.1913 }));

    expect(result.items.map((store) => store.id)).toEqual(['store-b', 'store-a']);
    expect(result.items[0]).toMatchObject({
      nearestBranchId: 'branch-b',
      nearestBranchName: 'Branch B',
      nearestBranchAreaName: 'Area B',
      nearestBranchAddress: 'Address B',
    });
    expect((result.items[0] as { distanceKm?: number }).distanceKm).toEqual(
      expect.any(Number),
    );
    expect(result.items[1]).toMatchObject({
      nearestBranchId: 'branch-a',
      nearestBranchAreaName: 'Area A',
    });
    // Nearby uses bounded database work for the page, its total, and its
    // category facets; it does not issue a query per returned Store.
    expect(queryRaw).toHaveBeenCalledTimes(3);
  });

  it.each([{ lat: 32.8872 }, { lng: 13.1913 }])(
    'rejects one coordinate without the other through DTO validation',
    async (coordinates) => {
      const errors = await validate(
        plainToInstance(PublicStoresQueryDto, coordinates),
      );

      expect(errors.map((error) => error.property)).toContain('coordinatePair');
    },
  );

  it('accepts a complete in-range coordinate pair', async () => {
    const errors = await validate(
      plainToInstance(PublicStoresQueryDto, { lat: 32.8872, lng: 13.1913 }),
    );

    expect(errors).toHaveLength(0);
  });

  it('retains latitude and longitude range validation', async () => {
    const errors = await validate(
      plainToInstance(PublicStoresQueryDto, { lat: 91, lng: 13.1913 }),
    );

    expect(errors.map((error) => error.property)).toContain('lat');
  });
});
