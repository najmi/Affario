import { NotFoundException } from "@nestjs/common";
import { NotificationsService } from "../src/notifications/notifications.service";
import { arabicDate, offerDiscountLine } from "../src/share/share.controller";
import { absoluteMediaUrl, offerShareUrl, shareBaseUrl } from "../src/share/share-links";
import { escapeHtml, renderSharePage } from "../src/share/share-page";

function sqlOf(call: unknown[]): string {
  const strings = call[0] as TemplateStringsArray;
  return Array.from(strings).join("?");
}

describe("NotificationsService alert job", () => {
  function setup(locked = true) {
    const executeRaw = jest.fn().mockResolvedValueOnce(2).mockResolvedValueOnce(1);
    const tx = {
      $queryRaw: jest.fn().mockResolvedValue([{ locked }]),
      $executeRaw: executeRaw,
      notification: { deleteMany: jest.fn().mockResolvedValue({ count: 4 }) },
    };
    const prisma = { $transaction: jest.fn((fn: (client: typeof tx) => unknown) => fn(tx)) };
    return { service: new NotificationsService(prisma as never), tx };
  }

  it("creates new-offer and ending-favourite alerts once and clears old ones", async () => {
    const { service, tx } = setup();

    await expect(service.runJob(new Date("2026-12-24T10:00:00Z"))).resolves.toEqual({
      newOffer: 2,
      ending: 1,
      removed: 4,
    });

    const [newOfferSql, endingSql] = tx.$executeRaw.mock.calls.map(sqlOf);
    expect(newOfferSql).toContain("JOIN followed_stores");
    expect(newOfferSql).toContain("ON CONFLICT (user_id, type, entity_id) DO NOTHING");
    expect(newOfferSql).toContain("d.created_at >=");
    expect(endingSql).toContain("JOIN favorite_deals");
    expect(endingSql).toContain("d.end_date =");
    expect(endingSql).toContain("ON CONFLICT (user_id, type, entity_id) DO NOTHING");
    // Only live offers produce alerts.
    for (const call of tx.$executeRaw.mock.calls) {
      const fragments = call
        .slice(1)
        .map((value: unknown) => (value as { sql?: string })?.sql ?? "")
        .join(" ");
      expect(fragments).toContain("d.status = 'active'");
    }
    expect(tx.notification.deleteMany).toHaveBeenCalledWith({
      where: { createdAt: { lt: new Date("2026-10-25T10:00:00Z") } },
    });
  });

  it("skips the run when another server holds the job lock", async () => {
    const { service, tx } = setup(false);

    await expect(service.runJob()).resolves.toEqual({ newOffer: 0, ending: 0, removed: 0 });
    expect(tx.$executeRaw).not.toHaveBeenCalled();
  });

  it("does not throw when the job fails", async () => {
    const prisma = { $transaction: jest.fn().mockRejectedValue(new Error("db down")) };
    const service = new NotificationsService(prisma as never);

    await expect(service.runJob()).resolves.toEqual({ newOffer: 0, ending: 0, removed: 0 });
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
