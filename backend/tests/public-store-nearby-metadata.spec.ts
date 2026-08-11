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
    { markExpiredOffers: jest.fn().mockResolvedValue(undefined) } as never,
    {} as never,
    {} as never,
  );
  jest.spyOn(service as any, 'assertLocation').mockResolvedValue(undefined);
  jest.spyOn(service as any, 'qualifyingStoreIds').mockResolvedValue(null);
  jest.spyOn(service as any, 'storeFacets').mockResolvedValue({});
  jest.spyOn(service as any, 'storeSummary').mockImplementation(async (store: unknown) => {
    const summary = store as { id: string; nameAr: string };
    return { id: summary.id, nameAr: summary.nameAr };
  });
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
      { id: 'store-b', nearestBranchId: 'branch-b', distanceKm: 0.1 },
      { id: 'store-a', nearestBranchId: 'branch-a', distanceKm: 0.3 },
      { id: 'store-without-branch', nearestBranchId: null, distanceKm: null },
    ]);

    const result = await service.listStores(query({ lat: 32.8872, lng: 13.1913 }));

    expect(result.items.map((store) => store.id)).toEqual(stores.map((store) => store.id));
    expect(result.items[0]).toMatchObject({ nearestBranchId: 'branch-b' });
    expect((result.items[0] as { distanceKm?: number }).distanceKm).toEqual(
      expect.any(Number),
    );
    expect(result.items[1]).toMatchObject({ nearestBranchId: 'branch-a' });
    expect(result.items[2]).not.toHaveProperty('nearestBranchId');
    expect(result.items[2]).not.toHaveProperty('distanceKm');
    expect(queryRaw).toHaveBeenCalledTimes(1);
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
