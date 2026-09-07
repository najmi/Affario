import { OfferPublishingService } from '../src/offers/offer-publishing.service';
import { PublicApiService } from '../src/public-api/public-api.service';

const utcDay = new Date('2026-08-16T12:00:00.000Z');

describe('Location Catalog publishing-date boundary', () => {
  it('uses the same UTC calendar date for public publishability and catalog SQL', async () => {
    const publishing = new OfferPublishingService({
      deal: { updateMany: jest.fn() },
      store: { findMany: jest.fn().mockResolvedValue([]) },
      category: { findMany: jest.fn().mockResolvedValue([]) },
      branch: { findMany: jest.fn().mockResolvedValue([]) },
    } as never);
    const publicWhere = await publishing.publishableWhere(utcDay);
    const queryRaw = jest.fn().mockResolvedValue([]);
    const service = new PublicApiService(
      { $queryRaw: queryRaw } as never,
      publishing,
      {} as never,
      {} as never,
    );

    await (service as any).activeOfferLocationCounts(utcDay);

    expect(publishing.publishingDate(utcDay)).toBe('2026-08-16');
    expect((publicWhere.startDate as { lte: Date }).lte.toISOString()).toBe(
      '2026-08-16T00:00:00.000Z',
    );
    expect((publicWhere.endDate as { gte: Date }).gte.toISOString()).toBe(
      '2026-08-16T00:00:00.000Z',
    );
    expect(queryRaw).toHaveBeenCalledTimes(2);
    const catalogSql = queryRaw.mock.calls[0][0] as {
      strings: readonly string[];
      values: readonly unknown[];
    };
    expect(catalogSql.values).toContain('2026-08-16');
    expect(catalogSql.strings.join(' ')).toContain('deal.start_date <= ');
    expect(catalogSql.strings.join(' ')).toContain('::date');
    expect(catalogSql.strings.join(' ')).toContain('deal.end_date >= ');
  });

  it.each([
    ['startDate = today', '2026-08-16', '2026-08-20', true],
    ['endDate = today', '2026-08-12', '2026-08-16', true],
    ['endDate = yesterday', '2026-08-12', '2026-08-15', false],
    ['startDate = tomorrow', '2026-08-17', '2026-08-20', false],
  ])('%s follows the shared publishing calendar boundary', async (_, startDate, endDate, expected) => {
    const publishing = new OfferPublishingService({
      deal: { updateMany: jest.fn() },
      store: { findMany: jest.fn().mockResolvedValue([{ id: 'store-1' }]) },
      category: { findMany: jest.fn().mockResolvedValue([{ id: 'category-1' }]) },
      branch: { findMany: jest.fn().mockResolvedValue([]) },
    } as never);
    const where = await publishing.publishableWhere(utcDay);
    const today = publishing.publishingDate(utcDay);

    expect(startDate <= today && endDate >= today).toBe(expected);
    expect((where.startDate as { lte: Date }).lte.toISOString().slice(0, 10)).toBe(today);
    expect((where.endDate as { gte: Date }).gte.toISOString().slice(0, 10)).toBe(today);
  });

  it('excludes structurally invalid store/branch scope combinations from public discovery', async () => {
    const publishing = new OfferPublishingService({
      deal: { updateMany: jest.fn() },
      store: { findMany: jest.fn().mockResolvedValue([{ id: 'store-1' }]) },
      category: { findMany: jest.fn().mockResolvedValue([{ id: 'category-1' }]) },
      branch: { findMany: jest.fn().mockResolvedValue([{ id: 'active-branch' }]) },
    } as never);

    const where = await publishing.publishableWhere(utcDay);

    expect(where.OR).toEqual([
      { scope: 'store', branchId: null },
      { scope: 'branch', branchId: { in: ['active-branch'] } },
    ]);
  });
});
