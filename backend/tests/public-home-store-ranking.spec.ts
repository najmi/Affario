import { PublicApiService } from '../src/public-api/public-api.service';

const homeStores = [
  { id: 'featured-both', nameAr: 'ألف', logoImageId: 'logo-1', coverImageId: 'cover-1' },
  { id: 'regular-both', nameAr: 'دال', logoImageId: 'logo-3', coverImageId: 'cover-2' },
  { id: 'featured-one', nameAr: 'باء', logoImageId: 'logo-2', coverImageId: null },
  { id: 'regular-one-alpha', nameAr: 'ألفا', logoImageId: null, coverImageId: 'cover-3' },
  { id: 'regular-one-beta', nameAr: 'بيتا', logoImageId: null, coverImageId: 'cover-4' },
  { id: 'regular-logo-only', nameAr: 'تاء', logoImageId: 'logo-4', coverImageId: null },
  { id: 'featured-none', nameAr: 'جيم', logoImageId: null, coverImageId: null },
  { id: 'regular-none', nameAr: 'زاي', logoImageId: null, coverImageId: null },
];

const additionalPublishableHomeStores = [
  { id: 'extra-1', nameAr: 'حاء', logoImageId: null, coverImageId: null },
  { id: 'extra-2', nameAr: 'طاء', logoImageId: null, coverImageId: null },
  { id: 'extra-3', nameAr: 'ياء', logoImageId: null, coverImageId: null },
  { id: 'extra-4', nameAr: 'كاف', logoImageId: null, coverImageId: null },
  { id: 'extra-5', nameAr: 'لام', logoImageId: null, coverImageId: null },
];

describe('PublicApiService.home store ranking', () => {
  it('ranks bounded Home stores by media completeness, then featured state and name', async () => {
    const publishableStores = [...homeStores, ...additionalPublishableHomeStores];
    const zeroOfferStore = {
      id: 'zero-offer-store',
      nameAr: 'متجر بلا عروض',
      logoImageId: null,
      coverImageId: null,
    };
    const rankedStoreIds = publishableStores.slice(0, 12).map((store) => store.id);
    const storeFindMany = jest
      .fn()
      .mockResolvedValue([...publishableStores, zeroOfferStore].reverse());
    const dealFindMany = jest.fn().mockResolvedValue(
      publishableStores.map((store) => ({ storeId: store.id })),
    );
    const queryRaw = jest.fn().mockResolvedValue(rankedStoreIds.map((id) => ({ id })));
    const service = new PublicApiService(
      {
        deal: { findMany: dealFindMany, groupBy: jest.fn().mockResolvedValue([]) },
        store: { findMany: storeFindMany },
        $queryRaw: queryRaw,
      } as never,
      {
        markExpiredOffers: jest.fn().mockResolvedValue(undefined),
        markExpiredOffersForPublicRead: jest.fn().mockResolvedValue(undefined),
        publishableWhere: jest.fn().mockResolvedValue({ status: 'active' }),
      } as never,
      { listCategories: jest.fn().mockResolvedValue([]) } as never,
      {} as never,
    );
    jest.spyOn(service as any, 'assertLocation').mockResolvedValue(undefined);
    jest.spyOn(service as any, 'offerLocationWhere').mockResolvedValue({});
    jest.spyOn(service as any, 'mapOffers').mockResolvedValue([]);
    jest
      .spyOn(service as any, 'storeSummaries')
      .mockImplementation(async (...args: unknown[]) => args[0]);

    const result = await service.home({});

    const storeIds = result.stores.map((store) => store.id);
    expect(storeIds).toEqual(rankedStoreIds);
    expect(result.storesTotal).toBe(publishableStores.length);
    expect(result.storesTotal).toBeGreaterThan(result.stores.length);
    expect(storeIds).not.toContain(zeroOfferStore.id);
    expect(storeIds.indexOf('regular-both')).toBeLessThan(storeIds.indexOf('featured-one'));
    expect(storeIds.indexOf('featured-one')).toBeLessThan(storeIds.indexOf('featured-none'));
    expect(storeIds.indexOf('featured-both')).toBeLessThan(storeIds.indexOf('regular-both'));
    expect(storeIds.indexOf('featured-none')).toBeLessThan(storeIds.indexOf('regular-none'));
    expect(storeIds.indexOf('regular-one-alpha')).toBeLessThan(storeIds.indexOf('regular-none'));
    expect(storeIds.indexOf('regular-one-alpha')).toBeLessThan(storeIds.indexOf('regular-one-beta'));
    expect(storeFindMany).toHaveBeenCalledWith({
      where: {
        id: { in: rankedStoreIds },
        status: 'active',
      },
    });
    expect(storeFindMany).toHaveBeenCalledTimes(1);
    expect(dealFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: { storeId: true },
        distinct: ['storeId'],
      }),
    );
    expect(queryRaw).toHaveBeenCalledTimes(1);
    const rankingSql = queryRaw.mock.calls[0][0] as { strings: readonly string[] };
    expect(rankingSql.strings.join(' ')).toContain('WHEN cover_image_id IS NOT NULL AND logo_image_id IS NOT NULL THEN 0');
    expect(rankingSql.strings.join(' ')).toContain('WHEN cover_image_id IS NOT NULL OR logo_image_id IS NOT NULL THEN 1');
    expect(rankingSql.strings.join(' ')).toContain('is_featured DESC');
    expect(rankingSql.strings.join(' ')).toContain('name_ar ASC');
    expect(rankingSql.strings.join(' ')).toContain('LIMIT 12');
  });
});
