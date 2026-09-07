import { ConflictException } from '@nestjs/common';
import { AdminOffersService } from '../src/admin/offers/admin-offers.service';

const admin = {
  id: 'admin-1',
  type: 'admin',
  role: 'super_admin',
  permissions: ['review_deals'],
};

function pausedOffer(overrides: Record<string, unknown> = {}) {
  return {
    id: 'offer-1',
    status: 'paused',
    pausedHasChanges: false,
    pauseReason: 'BACK_SOON',
    pausedAt: new Date('2026-09-01T00:00:00.000Z'),
    startDate: new Date('2026-09-01T00:00:00.000Z'),
    endDate: new Date('2026-09-30T00:00:00.000Z'),
    ...overrides,
  };
}

function createService(eligible = true) {
  const deal = {
    findFirst: jest.fn().mockResolvedValue(eligible ? { id: 'offer-1' } : null),
    update: jest.fn().mockImplementation(async ({ data }) => ({
      ...pausedOffer(),
      ...data,
    })),
  };
  const prisma = {
    deal,
    dealReviewNote: { create: jest.fn().mockResolvedValue(undefined) },
  };
  const publishing = {
    markExpiredOffers: jest.fn().mockResolvedValue(0),
    activationWhere: jest.fn().mockResolvedValue({
      startDate: { lte: new Date('2026-09-05T00:00:00.000Z') },
      endDate: { gte: new Date('2026-09-05T00:00:00.000Z') },
      OR: [
        { scope: 'store', branchId: null },
        { scope: 'branch', branchId: { in: ['active-branch'] } },
      ],
    }),
  };
  const service = new AdminOffersService(
    prisma as never,
    { recordAdminAction: jest.fn().mockResolvedValue(undefined) } as never,
    publishing as never,
  );
  const internals = service as unknown as {
    getDeal: jest.Mock;
    reviewResponse: jest.Mock;
  };
  internals.getDeal = jest.fn().mockResolvedValue(pausedOffer());
  internals.reviewResponse = jest.fn(async (deal) => deal);

  return { deal, publishing, service, internals };
}

describe('AdminOffersService paused offer resume', () => {
  it('reactivates an unchanged, currently eligible paused offer', async () => {
    const { deal, publishing, service } = createService(true);

    await expect(service.resume(admin as never, 'offer-1', {})).resolves.toMatchObject({
      status: 'active',
    });
    expect(publishing.activationWhere).toHaveBeenCalledTimes(1);
    expect(deal.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'active' }) }),
    );
  });

  it('returns an edited paused offer to review instead of activating it', async () => {
    const { deal, publishing, service, internals } = createService(true);
    internals.getDeal.mockResolvedValue(pausedOffer({ pausedHasChanges: true }));

    await expect(service.resume(admin as never, 'offer-1', {})).resolves.toMatchObject({
      status: 'pending_review',
    });
    expect(publishing.activationWhere).not.toHaveBeenCalled();
    expect(deal.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'pending_review',
          pausedHasChanges: false,
        }),
      }),
    );
  });

  it.each([
    ['inactive branch', { scope: 'branch', branchId: 'inactive-branch' }],
    ['expired date', { endDate: new Date('2026-09-04T00:00:00.000Z') }],
  ])('blocks an unchanged paused offer with an ineligible %s', async (_label, offer) => {
    const { deal, service, internals } = createService(false);
    internals.getDeal.mockResolvedValue(pausedOffer(offer));

    await expect(service.resume(admin as never, 'offer-1', {})).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(deal.update).not.toHaveBeenCalled();
  });
});
