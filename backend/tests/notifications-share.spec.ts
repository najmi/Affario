import { NotFoundException } from "@nestjs/common";
import {
  endingAlertContent,
  isQuietHour,
  MAX_NEW_OFFER_ALERTS_PER_DAY,
  newOfferAlertContent,
  NotificationsService,
  tripoliClock,
} from "../src/notifications/notifications.service";
import { arabicDate, offerDiscountLine } from "../src/share/share.controller";
import { absoluteMediaUrl, offerShareUrl, shareBaseUrl } from "../src/share/share-links";
import { escapeHtml, renderSharePage } from "../src/share/share-page";

describe("NotificationsService alert job", () => {
  const NOON_TRIPOLI = new Date("2026-12-25T10:00:00Z");

  function setup(options: {
    locked?: boolean;
    newOfferRows?: Array<Record<string, unknown>>;
    endingRows?: Array<Record<string, unknown>>;
    existing?: Array<Record<string, unknown>>;
  } = {}) {
    const queryRaw = jest.fn((strings: TemplateStringsArray) => {
      const sql = Array.from(strings).join("?");
      if (sql.includes("pg_try_advisory_xact_lock")) return Promise.resolve([{ locked: options.locked ?? true }]);
      if (sql.includes("JOIN followed_stores")) return Promise.resolve(options.newOfferRows ?? []);
      if (sql.includes("JOIN favorite_deals")) return Promise.resolve(options.endingRows ?? []);
      return Promise.resolve([]);
    });
    const tx = {
      $queryRaw: queryRaw,
      notification: {
        findMany: jest.fn().mockResolvedValue(options.existing ?? []),
        createMany: jest.fn((args: { data: unknown[] }) => Promise.resolve({ count: args.data.length })),
        update: jest.fn().mockResolvedValue({}),
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
    };
    const prisma = { $transaction: jest.fn((fn: (client: typeof tx) => unknown) => fn(tx)) };
    return { service: new NotificationsService(prisma as never), tx };
  }

  const offerRow = (store: number, offer: number, day = "2026-12-25") => ({
    user_id: "u1",
    store_id: `s${store}`,
    store_name: `متجر ${store}`,
    offer_id: `o${store}-${offer}`,
    title: `عرض ${offer}`,
    day,
  });

  it("groups a store's new offers into one alert per day", async () => {
    const { service, tx } = setup({ newOfferRows: [offerRow(1, 3), offerRow(1, 2), offerRow(1, 1)] });

    await expect(service.runJob(NOON_TRIPOLI)).resolves.toMatchObject({ newOffer: 1 });

    const [{ data }] = tx.notification.createMany.mock.calls[0] as [{ data: Array<Record<string, unknown>> }];
    expect(data).toEqual([
      expect.objectContaining({
        userId: "u1",
        dedupeKey: "new:s1:2026-12-25",
        title: "متجر 1 نشر 3 عروض جديدة",
        body: "آخرها: عرض 3",
        entityType: "store",
        entityId: "s1",
        data: { count: 3 },
      }),
    ]);
  });

  it("sends at most 3 new-offer alerts a day, busiest stores first", async () => {
    const rows = [offerRow(1, 1), offerRow(2, 1), offerRow(3, 1), offerRow(4, 1), offerRow(4, 2), offerRow(5, 1)];
    const { service, tx } = setup({ newOfferRows: rows });

    await service.runJob(NOON_TRIPOLI);

    const [{ data }] = tx.notification.createMany.mock.calls[0] as [{ data: Array<Record<string, unknown>> }];
    expect(data).toHaveLength(MAX_NEW_OFFER_ALERTS_PER_DAY);
    expect(data[0]).toMatchObject({ dedupeKey: "new:s4:2026-12-25", title: "متجر 4 نشر عرضين جديدين" });
  });

  it("counts alerts already sent today against the limit", async () => {
    const { service, tx } = setup({
      newOfferRows: [offerRow(9, 1)],
      existing: [1, 2, 3].map((n) => ({
        id: `n${n}`,
        userId: "u1",
        dedupeKey: `new:s${n}:2026-12-25`,
        data: { count: 1 },
        createdAt: new Date("2026-12-25T08:00:00Z"),
      })),
    });

    await expect(service.runJob(NOON_TRIPOLI)).resolves.toMatchObject({ newOffer: 0 });
    expect(tx.notification.createMany).not.toHaveBeenCalled();
  });

  it("updates today's alert when the same store posts more, and marks it unread", async () => {
    const { service, tx } = setup({
      newOfferRows: [offerRow(1, 2), offerRow(1, 1)],
      existing: [{ id: "n1", userId: "u1", dedupeKey: "new:s1:2026-12-25", data: { count: 1 }, createdAt: new Date("2026-12-25T08:00:00Z") }],
    });

    await expect(service.runJob(NOON_TRIPOLI)).resolves.toMatchObject({ newOffer: 1 });
    expect(tx.notification.update).toHaveBeenCalledWith({
      where: { id: "n1" },
      data: expect.objectContaining({ title: "متجر 1 نشر عرضين جديدين", readAt: null, data: { count: 2 } }),
    });
  });

  it("ignores offers older than yesterday", async () => {
    const { service, tx } = setup({ newOfferRows: [offerRow(1, 1, "2026-12-22")] });

    await service.runJob(NOON_TRIPOLI);
    expect(tx.notification.createMany).not.toHaveBeenCalled();
  });

  it("sends one reminder for all saved offers ending tomorrow", async () => {
    const { service, tx } = setup({
      endingRows: [
        { user_id: "u1", offer_id: "a", title: "خصم القهوة", store_name: "مقهى روق" },
        { user_id: "u1", offer_id: "b", title: "وجبة عائلية", store_name: "مطعم" },
      ],
    });

    await expect(service.runJob(NOON_TRIPOLI)).resolves.toMatchObject({ ending: 1 });
    const calls = tx.notification.createMany.mock.calls as Array<[{ data: Array<Record<string, unknown>> }]>;
    expect(calls[calls.length - 1][0].data).toEqual([
      expect.objectContaining({
        dedupeKey: "ending:2026-12-26",
        title: "عرضان من عروضك المحفوظة ينتهيان غداً",
        body: "خصم القهوة، وجبة عائلية",
        entityType: "favorites",
      }),
    ]);
  });

  it("creates nothing during quiet hours", async () => {
    const { service, tx } = setup({ newOfferRows: [offerRow(1, 1)] });

    // 23:30 in Tripoli.
    await expect(service.runJob(new Date("2026-12-25T21:30:00Z"))).resolves.toMatchObject({ newOffer: 0, ending: 0 });
    expect(tx.notification.createMany).not.toHaveBeenCalled();
    expect(isQuietHour(9)).toBe(false);
    expect(isQuietHour(8)).toBe(true);
    expect(isQuietHour(22)).toBe(true);
  });

  it("only includes people who want each kind of alert", async () => {
    const { service, tx } = setup();

    await service.runJob(NOON_TRIPOLI);
    const sql = tx.$queryRaw.mock.calls.map(([strings]) => Array.from(strings as TemplateStringsArray).join("?")).join("\n");
    expect(sql).toContain("u.alerts_new_offers = true");
    expect(sql).toContain("u.alerts_offer_ending = true");
  });

  it("skips the run when another server holds the job lock", async () => {
    const { service, tx } = setup({ locked: false, newOfferRows: [offerRow(1, 1)] });

    await expect(service.runJob(NOON_TRIPOLI)).resolves.toEqual({ newOffer: 0, ending: 0, removed: 0 });
    expect(tx.notification.createMany).not.toHaveBeenCalled();
  });

  it("does not throw when the job fails", async () => {
    const prisma = { $transaction: jest.fn().mockRejectedValue(new Error("db down")) };
    const service = new NotificationsService(prisma as never);

    await expect(service.runJob()).resolves.toEqual({ newOffer: 0, ending: 0, removed: 0 });
  });

  it("reads Tripoli time correctly across midnight", () => {
    expect(tripoliClock(new Date("2026-12-24T22:30:00Z"))).toEqual({ date: "2026-12-25", hour: 0 });
  });
});

describe("alert wording", () => {
  it("names a single new offer and opens it", () => {
    expect(newOfferAlertContent({ storeId: "s1", storeName: "مقهى روق", offers: [{ id: "o1", title: "خصم القهوة" }] })).toMatchObject({
      title: "عرض جديد من مقهى روق",
      entityType: "offer",
      entityId: "o1",
    });
  });

  it("uses correct Arabic counting", () => {
    const offers = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `o${i}`, title: `عرض ${i}` }));
    expect(newOfferAlertContent({ storeId: "s", storeName: "م", offers: offers(11) }).title).toBe("م نشر 11 عرضاً جديداً");
    expect(endingAlertContent(offers(4).map((o) => ({ ...o, storeName: "م" }))).title).toBe("4 من عروضك المحفوظة تنتهي غداً");
  });
});

describe("NotificationsService inbox", () => {
  const notification = {
    findMany: jest.fn(),
    count: jest.fn(),
    updateMany: jest.fn(),
    findFirst: jest.fn(),
  };
  const service = new NotificationsService({ notification } as never);

  beforeEach(() => jest.clearAllMocks());

  it("returns the latest alerts with a read flag", async () => {
    notification.findMany.mockResolvedValue([
      {
        id: "a1",
        type: "followed_store_new_offer",
        title: "عرض جديد من مقهى روق",
        body: "خصم القهوة",
        entityType: "offer",
        entityId: "offer-1",
        createdAt: new Date("2026-12-24T10:00:00Z"),
        readAt: null,
      },
    ]);
    notification.count.mockResolvedValue(1);

    const inbox = await service.inbox("user-1");

    expect(notification.findMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    expect(inbox).toEqual({
      unreadCount: 1,
      alerts: [expect.objectContaining({ id: "a1", read: false, entityId: "offer-1" })],
    });
  });

  it("marks only the user's own alert as read", async () => {
    notification.updateMany.mockResolvedValue({ count: 0 });
    notification.findFirst.mockResolvedValue(null);

    await expect(service.markRead("user-1", "someone-elses")).rejects.toBeInstanceOf(NotFoundException);
    expect(notification.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "someone-elses", userId: "user-1" } }),
    );
  });
});

describe("share links and pages", () => {
  const original = process.env.AFFARIO_PUBLIC_SHARE_BASE_URL;
  afterEach(() => {
    if (original === undefined) delete process.env.AFFARIO_PUBLIC_SHARE_BASE_URL;
    else process.env.AFFARIO_PUBLIC_SHARE_BASE_URL = original;
  });

  it("keeps links relative until a public address is configured", () => {
    delete process.env.AFFARIO_PUBLIC_SHARE_BASE_URL;
    expect(offerShareUrl("o1")).toBe("/offers/o1");
    expect(absoluteMediaUrl("/uploads/a.jpg")).toBeNull();

    process.env.AFFARIO_PUBLIC_SHARE_BASE_URL = "https://api.affario.ly/";
    expect(offerShareUrl("o1")).toBe("https://api.affario.ly/share/offers/o1");
    expect(absoluteMediaUrl("/uploads/a.jpg")).toBe("https://api.affario.ly/uploads/a.jpg");
  });

  it("refuses a share address with credentials or a query", () => {
    for (const value of ["https://user:pass@api.affario.ly", "https://api.affario.ly?x=1", "javascript:alert(1)"]) {
      process.env.AFFARIO_PUBLIC_SHARE_BASE_URL = value;
      expect(shareBaseUrl()).toBeNull();
    }
  });

  it("escapes merchant text so it cannot inject markup", () => {
    const html = renderSharePage({
      title: '<script>alert("x")</script>',
      description: 'خصم "كبير"',
      facts: ["<img src=x onerror=1>"],
      imageUrl: null,
      canonicalUrl: null,
      appUrl: null,
      deepLink: null,
    });

    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img src=x");
    expect(html).toContain(escapeHtml('<script>alert("x")</script>'));
    expect(html).toContain('<meta property="og:site_name" content="أفاريو Affario">');
  });

  it("adds preview image and links when available", () => {
    const html = renderSharePage({
      title: "خصم القهوة",
      description: "خصم 25% · لدى مقهى روق",
      facts: ["ساري حتى 2027-01-10"],
      imageUrl: "https://api.affario.ly/uploads/a.jpg",
      canonicalUrl: "https://api.affario.ly/share/offers/o1",
      appUrl: "https://affario.ly",
      deepLink: "affario://offers/o1",
    });

    expect(html).toContain('<meta property="og:image" content="https://api.affario.ly/uploads/a.jpg">');
    expect(html).toContain('href="affario://offers/o1"');
    expect(html).toContain('href="https://affario.ly"');
  });

  it("writes dates with Arabic month names", () => {
    expect(arabicDate("2027-01-31")).toBe("31 يناير 2027");
    expect(arabicDate("not-a-date")).toBe("not-a-date");
  });

  it("describes the discount from the offer fields", () => {
    expect(offerDiscountLine({ displayDiscountLabel: "اشترِ 1 واحصل على 1", discountType: null, discountValue: null, priceBefore: null, priceAfter: null } as never)).toBe("اشترِ 1 واحصل على 1");
    expect(offerDiscountLine({ displayDiscountLabel: null, discountType: "percentage", discountValue: 25, priceBefore: null, priceAfter: null } as never)).toBe("خصم 25%");
    expect(offerDiscountLine({ displayDiscountLabel: null, discountType: null, discountValue: null, priceBefore: 100, priceAfter: 80 } as never)).toBe("بدلاً من 100 د.ل الآن 80 د.ل");
  });
});
