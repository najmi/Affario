import { tripoliDateString, tripoliToday } from '../src/common/time/tripoli-date';
import { OfferPublishingService } from '../src/offers/offer-publishing.service';

describe('Tripoli calendar date for offers', () => {
  it('moves to the next day at midnight in Tripoli, not at midnight UTC', () => {
    expect(tripoliDateString(new Date('2026-12-30T21:59:00Z'))).toBe('2026-12-30');
    expect(tripoliDateString(new Date('2026-12-30T22:00:00Z'))).toBe('2026-12-31');
    expect(tripoliToday(new Date('2026-12-31T23:30:00Z')).toISOString()).toBe('2027-01-01T00:00:00.000Z');
  });

  it('hides an offer that ended yesterday from 00:00 Tripoli time', async () => {
    const updateMany = jest.fn().mockResolvedValue({ count: 1 });
    const service = new OfferPublishingService({ deal: { updateMany } } as never);

    // 00:30 in Tripoli on 1 January is still 31 December in UTC.
    await service.markExpiredOffers(new Date('2026-12-31T22:30:00Z'));

    expect(updateMany.mock.calls[0][0].where.endDate.lt.toISOString()).toBe('2027-01-01T00:00:00.000Z');
    expect(service.publishingDate(new Date('2026-12-31T22:30:00Z'))).toBe('2027-01-01');
  });
});
