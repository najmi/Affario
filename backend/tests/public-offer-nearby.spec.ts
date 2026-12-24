import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PublicOffersQueryDto } from '../src/public-api/dto/public-query.dto';
import { PublicApiService } from '../src/public-api/public-api.service';

const deals = [
  { id: 'near', storeId: 'store-a', categoryId: 'category-a' },
  { id: 'far', storeId: 'store-b', categoryId: 'category-a' },
  { id: 'unknown', storeId: 'store-c', categoryId: 'category-a' },
];

function nearbyQuery() {
  return Object.assign(new PublicOffersQueryDto(), {
    sort: 'nearby' as const,
    lat: 32.8872,
    lng: 13.1913,
    page: 1,
    limit: 2,
  });
}

function createService() {
  const queryRaw = jest
    .fn()
    .mockResolvedValueOnce([
      {
        id: 'near',
        nearestBranchId: 'branch-near',
        distanceKm: 0.1,
        navigationLatitude: 32.8872,
        navigationLongitude: 13.1913,
      },
      {
        id: 'far',
        nearestBranchId: 'branch-far',
        distanceKm: 1.2,
        navigationLatitude: 32.9,
        navigationLongitude: 13.2,
      },
    ])
    .mockResolvedValueOnce([{ total: 2 }]);
  const findMany = jest.fn().mockResolvedValue([...deals].reverse());
  const service = new PublicApiService(
    {
      deal: { findMany, count: jest.fn() },
      branch: { findMany: jest.fn().mockResolvedValue([]) },
      $queryRaw: queryRaw,
    } as never,
    {
      markExpiredOffers: jest.fn().mockResolvedValue(undefined), markExpiredOffersForPublicRead: jest.fn().mockResolvedValue(undefined),
      publishableWhere: jest.fn().mockResolvedValue({}),
    } as never,
    {} as never,
    {} as never,
  );
  jest.spyOn(service as any, 'assertLocation').mockResolvedValue(undefined);
  jest.spyOn(service as any, 'offerFilters').mockResolvedValue({});
  jest.spyOn(service as any, 'todayWhere').mockReturnValue({});
  jest.spyOn(service as any, 'offerFacets').mockResolvedValue({});
  jest
    .spyOn(service as any, 'mapOffers')
    .mockImplementation(async (...args: unknown[]) => args[0]);
  return { service, queryRaw, findMany };
}

describe('public nearby offers', () => {
  it('accepts nearby only with a complete coordinate pair', async () => {
    expect((await validate(plainToInstance(PublicOffersQueryDto, { sort: 'nearby', lat: 1, lng: 2 }))).length).toBe(0);
    for (const values of [{ sort: 'nearby' }, { sort: 'nearby', lat: 1 }, { sort: 'nearby', lng: 2 }]) {
      const properties = (await validate(plainToInstance(PublicOffersQueryDto, values))).map(
        (error) => error.property,
      );
      expect(properties).toContain('nearbyCoordinates');
    }
    expect(
      (await validate(
        plainToInstance(PublicOffersQueryDto, {
          nearby: true,
          sort: 'highest_discount',
          lat: 1,
          lng: 2,
        }),
      )).length,
    ).toBe(0);
  });

  it('ranks in SQL before pagination, preserves ranking metadata, and fetches offers once', async () => {
    const { service, queryRaw, findMany } = createService();
    const result = await service.listOffers(nearbyQuery());

    expect(result.pagination).toEqual({ page: 1, limit: 2, total: 2, totalPages: 1 });
    expect(result.items.map((item) => item.id)).toEqual(['near', 'far']);
    expect(result.items[0]).toMatchObject({
      nearestBranchId: 'branch-near',
      distanceKm: 0.1,
      navigationBranchId: 'branch-near',
      navigationLatitude: 32.8872,
      navigationLongitude: 13.1913,
    });
    expect(queryRaw).toHaveBeenCalledTimes(3);
    expect(findMany).toHaveBeenCalledTimes(1);
    const rankingSql = (queryRaw.mock.calls[0][0] as { strings: readonly string[] }).strings.join(' ');
    expect(rankingSql).toContain('JOIN LATERAL');
    const facetSql = (queryRaw.mock.calls[2][0] as { strings: readonly string[] }).strings.join(' ');
    expect(facetSql).toContain('COUNT(DISTINCT deal.id)');
    expect(facetSql).toContain('JOIN LATERAL');
    expect(rankingSql).toContain('deal.branch_id IS NOT NULL AND branch.id = deal.branch_id');
    expect(rankingSql).toContain('deal.branch_id IS NULL AND branch.store_id = deal.store_id');
    expect(rankingSql).toContain('navigationLatitude');
    expect(rankingSql).toContain('navigationLongitude');
    expect(rankingSql).toContain('OFFSET');
    expect(rankingSql).toContain('LIMIT');
  });

  it('keeps non-nearby requests on the existing Prisma ordering path', async () => {
    const { service, queryRaw, findMany } = createService();
    await service.listOffers(Object.assign(new PublicOffersQueryDto(), { sort: 'latest', page: 1, limit: 20 }));
    expect(queryRaw).not.toHaveBeenCalled();
    expect(findMany).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['nearby', 'nearest."distanceKm" ASC'],
    ['latest', 'deal.created_at DESC, deal.id DESC'],
    ['highest_discount', 'deal.discount_value DESC NULLS LAST'],
    ['ending_soon', 'deal.end_date ASC, deal.created_at DESC, deal.id DESC'],
  ] as const)(
    'keeps valid-distance eligibility while %s changes only nearby ordering',
    (sort, expectedOrder) => {
      expect((createService().service as any).nearbyOfferOrder(sort).strings.join(' ')).toContain(
        expectedOrder,
      );
    },
  );
});
