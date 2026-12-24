import { PublicApiService } from '../src/public-api/public-api.service';

describe('public nearby category facets', () => {
  it('returns only the database union of valid-distance offer and store categories', async () => {
    const queryRaw = jest.fn().mockResolvedValue([
      { id: 'restaurant', name: 'مطاعم' },
      { id: 'electronics', name: 'إلكترونيات' },
    ]);
    const service = new PublicApiService(
      { $queryRaw: queryRaw } as never,
      { markExpiredOffers: jest.fn().mockResolvedValue(undefined), markExpiredOffersForPublicRead: jest.fn().mockResolvedValue(undefined) } as never,
      {} as never,
      {} as never,
    );

    await expect(
      service.nearbyCategoryFacets({ lat: 32.8872, lng: 13.1913 }),
    ).resolves.toEqual({
      categories: [
        { id: 'restaurant', name: 'مطاعم' },
        { id: 'electronics', name: 'إلكترونيات' },
      ],
    });

    const sql = (queryRaw.mock.calls[0][0] as { strings: readonly string[] }).strings.join(' ');
    expect(sql).toContain('nearby_offer_categories');
    expect(sql).toContain('nearby_store_categories');
    expect(sql).toContain('JOIN LATERAL');
    expect(sql).toContain('latitude BETWEEN -90 AND 90');
  });
});
