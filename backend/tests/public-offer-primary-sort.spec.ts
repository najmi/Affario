import { PublicApiService } from '../src/public-api/public-api.service';
import { PublicOffersQueryDto } from '../src/public-api/dto/public-query.dto';

describe('public offer primary sort dispatch', () => {
  const service = new PublicApiService({} as never, {} as never, {} as never, {} as never);

  it.each([
    ['latest', [{ createdAt: 'desc' }, { id: 'desc' }]],
    [
      'highest_discount',
      [
        { discountValue: 'desc' },
        { endDate: 'asc' },
        { createdAt: 'desc' },
        { id: 'desc' },
      ],
    ],
    [
      'ending_soon',
      [{ endDate: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }],
    ],
  ] as const)('%s maps to its distinct database ordering', (sort, expected) => {
    expect((service as any).offerOrder(sort)).toEqual(expected);
  });

  it('does not let the minimum-discount filter replace an explicit primary sort', () => {
    expect((service as any).offerOrder('ending_soon', 20)).toEqual([
      { endDate: 'asc' },
      { createdAt: 'desc' },
      { id: 'desc' },
    ]);
  });

  it.each([
    ['latest', ['newest', 'middle', 'oldest']],
    ['highest_discount', ['forty-percent', 'twenty-percent']],
    ['ending_soon', ['tomorrow', 'five-days', 'ten-days']],
  ] as const)('%s preserves the matching database result order', async (sort, ids) => {
    const findMany = jest.fn().mockImplementation(({ orderBy }) => {
      if (orderBy[0].createdAt === 'desc') {
        return [{ id: 'newest' }, { id: 'middle' }, { id: 'oldest' }];
      }
      if (orderBy[0].discountValue === 'desc') {
        return [{ id: 'forty-percent' }, { id: 'twenty-percent' }];
      }
      return [{ id: 'tomorrow' }, { id: 'five-days' }, { id: 'ten-days' }];
    });
    const sortableService = new PublicApiService(
      { deal: { count: jest.fn().mockResolvedValue(3), findMany } } as never,
      {
        markExpiredOffers: jest.fn().mockResolvedValue(undefined), markExpiredOffersForPublicRead: jest.fn().mockResolvedValue(undefined),
        publishableWhere: jest.fn().mockResolvedValue({ status: 'active' }),
      } as never,
      {} as never,
      {} as never,
    );
    jest.spyOn(sortableService as any, 'assertLocation').mockResolvedValue(undefined);
    jest.spyOn(sortableService as any, 'offerFilters').mockResolvedValue({
      categoryId: 'category-a',
      cityId: 'city-a',
      areaId: 'area-a',
    });
    jest.spyOn(sortableService as any, 'todayWhere').mockReturnValue({});
    jest.spyOn(sortableService as any, 'offerFacets').mockResolvedValue({});
    const mapOffers = jest
      .spyOn(sortableService as any, 'mapOffers')
      .mockImplementation(async (...args: unknown[]) => args[0] as unknown[]);

    const result = await sortableService.listOffers(
      Object.assign(new PublicOffersQueryDto(), {
        sort,
        categoryId: 'category-a',
        cityId: 'city-a',
        areaId: 'area-a',
        page: 1,
        limit: 20,
      }),
    );

    expect(result.items.map((offer) => offer.id)).toEqual(ids);
    expect(findMany.mock.calls[0][0].where.AND).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ categoryId: 'category-a', cityId: 'city-a', areaId: 'area-a' }),
      ]),
    );
    expect(mapOffers).toHaveBeenCalledWith(
      expect.any(Array),
      sort === 'highest_discount',
    );
  });

  it('uses the numeric percentage value for the public label used by sorted cards', () => {
    expect((service as any).publicDiscountLabel('percentage', 40, '20%')).toBe('40%');
    expect((service as any).publicDiscountLabel('percentage', 20, 'custom label')).toBe('20%');
    expect(
      (service as any).publicDiscountLabel('fixed_amount', 40, 'خصم 40 دينار'),
    ).toBe('خصم 40 دينار');
  });
});
