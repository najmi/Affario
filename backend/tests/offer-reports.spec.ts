import { NotFoundException } from "@nestjs/common";
import { cleanReportNotes, OfferReportsService } from "../src/offer-reports/offer-reports.service";

describe("OfferReportsService", () => {
  function setup() {
    const prisma = {
      deal: { findFirst: jest.fn(), findMany: jest.fn() },
      dealReport: { create: jest.fn(), count: jest.fn(), updateMany: jest.fn() },
      store: { findMany: jest.fn() },
      $queryRaw: jest.fn(),
    };
    const abuse = { assertEngagementEventAllowed: jest.fn() };
    const auditLogs = { recordAdminAction: jest.fn() };
    return { prisma, abuse, auditLogs, service: new OfferReportsService(prisma as never, abuse as never, auditLogs as never) };
  }

  it("stores a report for a public offer after the rate limit check", async () => {
    const { prisma, abuse, service } = setup();
    prisma.deal.findFirst.mockResolvedValue({ id: "offer-1" });

    await expect(service.create("offer-1", "offer_ended", " انتهى أمس ", "10.0.0.1")).resolves.toEqual({ received: true });

    expect(abuse.assertEngagementEventAllowed).toHaveBeenCalledWith("offer-report", "10.0.0.1", "offer-1", undefined);
    expect(prisma.deal.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ status: { in: ["active", "paused"] } }) }),
    );
    expect(prisma.dealReport.create).toHaveBeenCalledWith({
      data: { dealId: "offer-1", reportType: "offer_ended", notes: "انتهى أمس", status: "open" },
    });
  });

  it("refuses a report on an offer that is not public", async () => {
    const { prisma, service } = setup();
    prisma.deal.findFirst.mockResolvedValue(null);

    await expect(service.create("offer-x", "other", undefined)).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.dealReport.create).not.toHaveBeenCalled();
  });

  it("removes phone numbers and links from notes", () => {
    expect(cleanReportNotes("اتصل 0912345678 أو https://x.com/a")).toBe("اتصل [رقم] أو [رابط]");
    expect(cleanReportNotes("   ")).toBeNull();
    expect(cleanReportNotes("أ".repeat(400))?.length).toBe(300);
  });

  it("groups reports by offer with the most reported first", async () => {
    const { prisma, service } = setup();
    const at = (iso: string) => new Date(iso);
    prisma.$queryRaw
      .mockResolvedValueOnce([
        { deal_id: "o1", report_type: "offer_ended", count: 1, first_at: at("2026-12-20T10:00:00Z"), last_at: at("2026-12-20T10:00:00Z") },
        { deal_id: "o2", report_type: "offer_ended", count: 3, first_at: at("2026-12-21T10:00:00Z"), last_at: at("2026-12-23T10:00:00Z") },
        { deal_id: "o2", report_type: "wrong_price", count: 1, first_at: at("2026-12-22T10:00:00Z"), last_at: at("2026-12-22T10:00:00Z") },
      ])
      .mockResolvedValueOnce([
        { deal_id: "o2", report_type: "offer_ended", notes: "انتهى", created_at: at("2026-12-23T10:00:00Z") },
      ]);
    prisma.dealReport.count.mockResolvedValue(5);
    prisma.deal.findMany.mockResolvedValue([
      { id: "o1", title: "عرض أ", status: "active", endDate: at("2027-01-10T00:00:00Z"), storeId: "s1" },
      { id: "o2", title: "عرض ب", status: "active", endDate: at("2027-01-05T00:00:00Z"), storeId: "s1" },
    ]);
    prisma.store.findMany.mockResolvedValue([{ id: "s1", nameAr: "مقهى روق" }]);

    const result = await service.list("open");

    expect(result.openTotal).toBe(5);
    expect(result.groups.map((group) => group.offerId)).toEqual(["o2", "o1"]);
    expect(result.groups[0]).toMatchObject({
      total: 4,
      byReason: { offer_ended: 3, wrong_price: 1 },
      storeName: "مقهى روق",
      latestNotes: [{ reason: "offer_ended", notes: "انتهى", createdAt: "2026-12-23T10:00:00.000Z" }],
      firstReportedAt: "2026-12-21T10:00:00.000Z",
      lastReportedAt: "2026-12-23T10:00:00.000Z",
    });
  });

  it("closes open reports and records who did it", async () => {
    const { prisma, auditLogs, service } = setup();
    prisma.dealReport.updateMany.mockResolvedValue({ count: 2 });

    await expect(
      service.close({ id: "admin-1" } as never, "o2", "resolved", { requestId: "r1" }),
    ).resolves.toEqual({ closed: 2 });

    expect(prisma.dealReport.updateMany).toHaveBeenCalledWith({
      where: { dealId: "o2", status: "open" },
      data: expect.objectContaining({ status: "resolved", resolvedByAdminUserId: "admin-1" }),
    });
    expect(auditLogs.recordAdminAction).toHaveBeenCalledWith(
      expect.objectContaining({ action: "offer_reports_resolved", entityId: "o2" }),
    );
  });

  it("reports nothing to close as not found", async () => {
    const { prisma, service } = setup();
    prisma.dealReport.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.close({ id: "admin-1" } as never, "o9", "dismissed", {})).rejects.toBeInstanceOf(NotFoundException);
  });

  it("lists open reports on the merchant's own offers, most reported first", async () => {
    const { prisma, service } = setup();
    prisma.$queryRaw.mockResolvedValue([
      { deal_id: "o1", title: "عرض أ", report_type: "wrong_price", count: 1 },
      { deal_id: "o2", title: "عرض ب", report_type: "offer_ended", count: 2 },
      { deal_id: "o2", title: "عرض ب", report_type: "other", count: 1 },
    ]);
    (prisma.dealReport as unknown as { findMany: jest.Mock }).findMany = jest
      .fn()
      .mockResolvedValue([{ dealId: "o2", notes: "انتهى أمس" }, { dealId: "o2", notes: "أقدم" }]);

    const reports = await service.openForStore("store-1");

    expect(reports).toEqual([
      { offerId: "o2", offerTitle: "عرض ب", total: 3, byReason: { offer_ended: 2, other: 1 }, latestNote: "انتهى أمس" },
      { offerId: "o1", offerTitle: "عرض أ", total: 1, byReason: { wrong_price: 1 }, latestNote: null },
    ]);
  });
});
