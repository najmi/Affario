import { PublicApiService } from '../src/public-api/public-api.service';

describe('PublicApiService.nearestActiveBranchesForStores', () => {
  const userCoordinates = { latitude: 32.8872, longitude: 13.1913 };

  function createService(branches: unknown[]) {
    const findMany = jest.fn().mockResolvedValue(branches);
    const service = new PublicApiService(
      { branch: { findMany } } as never,
      {} as never,
      {} as never,
      {} as never,
    );
    return { findMany, service };
  }

  it('selects the nearest valid active branch for one store', async () => {
    const { service } = createService([
      { id: 'far', storeId: 'store-a', latitude: 33.2, longitude: 13.5 },
      { id: 'near', storeId: 'store-a', latitude: 32.888, longitude: 13.192 },
    ]);

    const result = await service.nearestActiveBranchesForStores({
      ...userCoordinates,
      storeIds: ['store-a'],
    });

    expect(result).toHaveLength(1);
    expect(result[0].branchId).toBe('near');
  });

  it('calculates the nearest branch independently for each selected store', async () => {
    const { service } = createService([
      { id: 'a-far', storeId: 'store-a', latitude: 33.2, longitude: 13.5 },
      { id: 'a-near', storeId: 'store-a', latitude: 32.888, longitude: 13.192 },
      { id: 'b-near', storeId: 'store-b', latitude: 32.89, longitude: 13.19 },
      { id: 'b-far', storeId: 'store-b', latitude: 32.4, longitude: 15.09 },
    ]);

    const result = await service.nearestActiveBranchesForStores({
      ...userCoordinates,
      storeIds: ['store-a', 'store-b'],
    });

    expect(result.map((item) => item.branchId)).toEqual(['a-near', 'b-near']);
  });

  it('ignores branches without a complete valid coordinate pair', async () => {
    const { service } = createService([
      { id: 'missing-latitude', storeId: 'store-a', latitude: null, longitude: 13.1913 },
      { id: 'invalid', storeId: 'store-a', latitude: 91, longitude: 13.1913 },
      { id: 'valid', storeId: 'store-a', latitude: 32.89, longitude: 13.19 },
    ]);

    const result = await service.nearestActiveBranchesForStores({
      ...userCoordinates,
      storeIds: ['store-a'],
    });

    expect(result.map((item) => item.branchId)).toEqual(['valid']);
  });

  it('filters inactive branches in its single Prisma query', async () => {
    const { findMany, service } = createService([
      { id: 'active', storeId: 'store-a', latitude: 32.89, longitude: 13.19 },
    ]);

    await service.nearestActiveBranchesForStores({
      ...userCoordinates,
      storeIds: ['store-a', 'store-b'],
    });

    expect(findMany).toHaveBeenCalledTimes(1);
    expect(findMany).toHaveBeenCalledWith({
      where: {
        storeId: { in: ['store-a', 'store-b'] },
        status: 'active',
        latitude: { not: null },
        longitude: { not: null },
      },
      select: {
        id: true,
        storeId: true,
        latitude: true,
        longitude: true,
      },
    });
  });

  it('omits stores without valid active coordinates and preserves selected store order', async () => {
    const { service } = createService([
      { id: 'a', storeId: 'store-a', latitude: 32.89, longitude: 13.19 },
      { id: 'b', storeId: 'store-b', latitude: 32.9, longitude: 13.2 },
    ]);

    const result = await service.nearestActiveBranchesForStores({
      ...userCoordinates,
      storeIds: ['store-b', 'store-without-coordinates', 'store-a'],
    });

    expect(result.map((item) => item.storeId)).toEqual(['store-b', 'store-a']);
  });
});
