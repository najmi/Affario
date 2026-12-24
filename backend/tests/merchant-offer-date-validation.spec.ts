import { MerchantApiService } from '../src/merchant/merchant-api.service';

const owner = {
  id: 'merchant-owner',
  type: 'merchant',
  role: 'merchant_owner',
};

const today = new Date('2026-09-05T00:00:00.000Z');

function offer(overrides: Record<string, unknown> = {}) {
  return {
    id: 'offer-1',
    storeId: 'store-1',
    branchId: null,
    scope: 'store',
    title: 'عرض تجريبي',
    description: 'وصف',
    categoryId: 'category-1',
    subcategoryId: null,
    discountType: 'percentage',
    discountValue: 20,
    displayDiscountLabel: null,
    priceBefore: null,
    priceAfter: null,
    startDate: new Date('2026-08-01T00:00:00.000Z'),
    endDate: new Date('2026-09-20T00:00:00.000Z'),
    terms: null,
    availabilityNote: null,
    status: 'draft',
    ...overrides,
  };
}

function createPayload(overrides: Record<string, unknown> = {}) {
  return {
    title: 'عرض تجريبي',
    categoryId: 'category-1',
    startDate: '2026-09-05',
    endDate: '2026-09-05',
    discountType: 'percentage',
    discountValue: 20,
    ...overrides,
  };
}

function createService(existing = offer()) {
  const deal = {
    create: jest.fn().mockImplementation(async ({ data }) => offer({ ...data })),
    update: jest
      .fn()
      .mockImplementation(async ({ data }) => offer({ ...existing, ...data })),
  };
  const prisma = {
    deal,
    category: { findFirst: jest.fn().mockResolvedValue({ id: 'category-1' }) },
    branch: { findFirst: jest.fn() },
    store: { findUnique: jest.fn().mockResolvedValue({ categoryId: 'category-1' }) },
  };
  const service = new MerchantApiService(
    prisma as never,
    { recordMerchantAction: jest.fn().mockResolvedValue(undefined) } as never,
    { markExpiredOffers: jest.fn().mockResolvedValue(0) } as never,
    {} as never,
    {} as never,
    {} as never,
  );
  const internals = service as unknown as {
    getAssignment: jest.Mock;
    getOwnedOffer: jest.Mock;
    offerResponse: jest.Mock;
    record: jest.Mock;
    today: jest.Mock;
  };
  internals.getAssignment = jest.fn().mockResolvedValue({ storeId: 'store-1' });
  internals.getOwnedOffer = jest.fn().mockResolvedValue(existing);
  internals.offerResponse = jest.fn(async (value) => value);
  internals.record = jest.fn().mockResolvedValue(undefined);
  internals.today = jest.fn(() => today);

  return { deal, service };
}

describe('MerchantApiService offer date validation', () => {
  it.each([
    ['rejects a new offer with yesterday as its start date', { startDate: '2026-09-04' }, 'لا يمكن أن يكون تاريخ بداية العرض قبل تاريخ اليوم.'],
    ['rejects a new offer with yesterday as its end date', { endDate: '2026-09-04' }, 'لا يمكن أن يكون تاريخ نهاية العرض قبل تاريخ اليوم.'],
    ['rejects a new offer ending before it starts', { startDate: '2026-09-06', endDate: '2026-09-05' }, 'يجب أن يكون تاريخ نهاية العرض مساويًا لتاريخ البداية أو بعده.'],
  ])('%s', async (_label, overrides, message) => {
    const { service } = createService();

    await expect(
      service.createOffer(owner as never, createPayload(overrides) as never, {}),
    ).rejects.toThrow(message);
  });

  it.each([
    ['today through today', { startDate: '2026-09-05', endDate: '2026-09-05' }],
    ['today through a future date', { startDate: '2026-09-05', endDate: '2026-09-06' }],
    ['future through future', { startDate: '2026-09-06', endDate: '2026-09-07' }],
  ])('accepts a new offer from %s', async (_label, dates) => {
    const { deal, service } = createService();

    await expect(
      service.createOffer(owner as never, createPayload(dates) as never, {}),
    ).resolves.toBeDefined();
    expect(deal.create).toHaveBeenCalledTimes(1);
    expect(deal.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          startDate: new Date(dates.startDate),
          endDate: new Date(dates.endDate),
        }),
      }),
    );
  });

  it('allows an unrelated update with an unchanged historical start date', async () => {
    const existing = offer();
    const { service } = createService(existing);

    await expect(
      service.updateOffer(
        owner as never,
        existing.id,
        { description: 'وصف محدث' } as never,
        {},
      ),
    ).resolves.toMatchObject({ description: 'وصف محدث' });
  });

  it('does not mutate dates when an existing offer updates an unrelated field', async () => {
    const existing = offer();
    const { deal, service } = createService(existing);

    await service.updateOffer(
      owner as never,
      existing.id,
      { description: 'وصف محدث' } as never,
      {},
    );
    expect(deal.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          startDate: undefined,
          endDate: undefined,
        }),
      }),
    );
  });

  it('allows an expired offer to save an unrelated archival edit without changing dates', async () => {
    const existing = offer({ endDate: new Date('2026-09-04T00:00:00.000Z') });
    const { deal, service } = createService(existing);

    await expect(
      service.updateOffer(
        owner as never,
        existing.id,
        { description: 'وصف أرشيفي محدث' } as never,
        {},
      ),
    ).resolves.toMatchObject({ description: 'وصف أرشيفي محدث' });
    expect(deal.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          startDate: undefined,
          endDate: undefined,
        }),
      }),
    );
  });

  it.each(['2026-09-05', '2026-09-06'])('allows an expired offer end date to be updated to %s', async (endDate) => {
    const existing = offer({ endDate: new Date('2026-09-04T00:00:00.000Z') });
    const { deal, service } = createService(existing);

    await expect(
      service.updateOffer(owner as never, existing.id, { endDate } as never, {}),
    ).resolves.toBeDefined();
    expect(deal.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ endDate: new Date(endDate) }),
      }),
    );
  });

  it('rejects a branch-scoped offer without a branch', async () => {
    const { deal, service } = createService();

    await expect(
      service.createOffer(
        owner as never,
        createPayload({ scope: 'branch' }) as never,
        {},
      ),
    ).rejects.toThrow('يجب تحديد فرع للعروض الخاصة بالفرع.');
    expect(deal.create).not.toHaveBeenCalled();
  });

  it('rejects a store-scoped offer with a branch', async () => {
    const { deal, service } = createService();

    await expect(
      service.createOffer(
        owner as never,
        createPayload({ scope: 'store', branchId: 'branch-1' }) as never,
        {},
      ),
    ).rejects.toThrow('لا يمكن ربط عرض المتجر بفرع محدد.');
    expect(deal.create).not.toHaveBeenCalled();
  });

  it('rejects a branch that belongs to another store', async () => {
    const { deal, service } = createService();

    await expect(
      service.createOffer(
        owner as never,
        createPayload({ scope: 'branch', branchId: 'other-store-branch' }) as never,
        {},
      ),
    ).rejects.toBeDefined();
    expect(deal.create).not.toHaveBeenCalled();
  });

  it('rejects changing an existing start date to yesterday', async () => {
    const { service } = createService();

    await expect(
      service.updateOffer(
        owner as never,
        'offer-1',
        { startDate: '2026-09-04' } as never,
        {},
      ),
    ).rejects.toThrow('لا يمكن أن يكون تاريخ بداية العرض قبل تاريخ اليوم.');
  });

  it('rejects changing an existing end date to yesterday', async () => {
    const { service } = createService();

    await expect(
      service.updateOffer(
        owner as never,
        'offer-1',
        { endDate: '2026-09-04' } as never,
        {},
      ),
    ).rejects.toThrow('لا يمكن أن يكون تاريخ نهاية العرض قبل تاريخ اليوم.');
  });

  it('rejects changing an existing end date before its effective start date', async () => {
    const { service } = createService(
      offer({ startDate: new Date('2026-09-08T00:00:00.000Z') }),
    );

    await expect(
      service.updateOffer(
        owner as never,
        'offer-1',
        { endDate: '2026-09-07' } as never,
        {},
      ),
    ).rejects.toThrow('يجب أن يكون تاريخ نهاية العرض مساويًا لتاريخ البداية أو بعده.');
  });
});
