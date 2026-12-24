import { ConflictException, ForbiddenException } from "@nestjs/common";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { OfferStatusDto } from "../src/merchant/dto/merchant-api.dto";
import { MerchantApiService } from "../src/merchant/merchant-api.service";

const owner = {
  id: "merchant-owner",
  type: "merchant",
  role: "merchant_owner",
};

function createService(existingStatus: string, eligible = true) {
  const deal = {
    findFirst: jest.fn().mockResolvedValue(eligible ? { id: "offer-1" } : null),
    update: jest.fn().mockImplementation(async ({ data }) => ({
      id: "offer-1",
      status: data.status,
    })),
    findMany: jest.fn(),
  };
  const prisma = {
    deal,
    dealImage: {
      deleteMany: jest.fn(),
      create: jest.fn(),
    },
    store: { findUnique: jest.fn().mockResolvedValue({ status: "active" }) },
    category: { findUnique: jest.fn().mockResolvedValue({ status: "active" }) },
    branch: { findUnique: jest.fn().mockResolvedValue({ status: "active" }) },
    $transaction: jest.fn().mockResolvedValue([]),
  };
  const publishing = {
    markExpiredOffers: jest.fn().mockResolvedValue(0),
    activationWhere: jest.fn().mockResolvedValue({
      startDate: { lte: new Date("2026-08-16T00:00:00.000Z") },
      endDate: { gte: new Date("2026-08-16T00:00:00.000Z") },
    }),
    publishableWhere: jest.fn().mockResolvedValue({
      status: "active",
      startDate: { lte: new Date("2026-08-16T00:00:00.000Z") },
      endDate: { gte: new Date("2026-08-16T00:00:00.000Z") },
    }),
  };
  const service = new MerchantApiService(
    prisma as never,
    { recordMerchantAction: jest.fn().mockResolvedValue(undefined) } as never,
    publishing as never,
    {
      assertLinkableMedia: jest.fn().mockResolvedValue({
        id: "media-1",
        originalFilename: "offer.webp",
        sanitizedFilename: "offer.webp",
        mimeType: "image/webp",
        fileSizeBytes: 10,
        width: 10,
        height: 10,
        storageProvider: "local",
        storageKey: "offer.webp",
        imageUrl: "/uploads/offer.webp",
      }),
      record: jest.fn().mockResolvedValue(undefined),
    } as never,
    {} as never,
    {} as never,
  );
  const serviceInternals = service as never as {
    getOwnedOffer: jest.Mock;
    offerResponse: jest.Mock;
    record: jest.Mock;
  };
  serviceInternals.getOwnedOffer = jest.fn().mockResolvedValue({
    id: "offer-1",
    status: existingStatus,
    endDate: new Date("2026-12-31T00:00:00.000Z"),
    pausedAt: null,
    pausedHasChanges: false,
    updatedAt: new Date("2026-08-16T00:00:00.000Z"),
  });
  serviceInternals.offerResponse = jest.fn(async (offer) => offer);
  serviceInternals.record = jest.fn().mockResolvedValue(undefined);

  return { deal, prisma, publishing, service, serviceInternals };
}

describe("MerchantApiService offer status transitions", () => {
  it("allows an owner to pause an active offer", async () => {
    const { deal, service } = createService("active");

    await expect(
      service.updateOfferStatus(
        owner as never,
        "offer-1",
        { status: "paused", reason: "OUT_OF_STOCK" },
        {},
      ),
    ).resolves.toEqual({ id: "offer-1", status: "paused" });
    expect(deal.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "paused",
          pauseReason: "OUT_OF_STOCK",
          pausedHasChanges: false,
        }),
      }),
    );
  });

  it("requires one public-safe reason when pausing through the HTTP DTO", async () => {
    const missingReason = await validate(
      plainToInstance(OfferStatusDto, { status: "paused" }),
    );
    const invalidReason = await validate(
      plainToInstance(OfferStatusDto, {
        status: "paused",
        reason: "internal-only",
      }),
    );
    const validReason = await validate(
      plainToInstance(OfferStatusDto, {
        status: "paused",
        reason: "BACK_SOON",
      }),
    );

    expect(missingReason.map((error) => error.property)).toContain("reason");
    expect(invalidReason.map((error) => error.property)).toContain("reason");
    expect(validReason).toHaveLength(0);
  });

  it("allows an eligible owner to reactivate a paused offer", async () => {
    const { deal, publishing, service } = createService("paused");

    await expect(
      service.updateOfferStatus(owner as never, "offer-1", { status: "active" }, {}),
    ).resolves.toEqual({ id: "offer-1", status: "active" });
    expect(publishing.activationWhere).toHaveBeenCalledTimes(1);
    expect(deal.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "active",
          pauseReason: null,
          pausedAt: null,
          pausedHasChanges: false,
        }),
      }),
    );
  });

  it("submits an edited paused offer for review", async () => {
    const { deal, service, serviceInternals } = createService("paused");
    serviceInternals.getOwnedOffer.mockResolvedValue({
      id: "offer-1",
      status: "paused",
      endDate: new Date("2026-12-31T00:00:00.000Z"),
      pausedAt: new Date("2026-08-16T10:00:00.000Z"),
      pausedHasChanges: true,
    });

    await expect(
      service.submitOfferForReview(owner as never, "offer-1", {}),
    ).resolves.toEqual({ id: "offer-1", status: "pending_review" });
    expect(deal.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "pending_review",
          pauseReason: null,
          pausedAt: null,
          pausedHasChanges: false,
        }),
      }),
    );
  });

  it("does not submit an unchanged paused offer for review", async () => {
    const { deal, service, serviceInternals } = createService("paused");
    serviceInternals.getOwnedOffer.mockResolvedValue({
      id: "offer-1",
      status: "paused",
      endDate: new Date("2026-12-31T00:00:00.000Z"),
      pausedAt: new Date("2026-08-16T10:00:00.000Z"),
      pausedHasChanges: false,
    });

    await expect(
      service.submitOfferForReview(owner as never, "offer-1", {}),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(deal.update).not.toHaveBeenCalled();
  });

  it("rejects an expired offer before it can be submitted for review", async () => {
    const { deal, service, serviceInternals } = createService("draft");
    serviceInternals.getOwnedOffer.mockResolvedValue({
      id: "offer-1",
      status: "draft",
      endDate: new Date("2000-01-01T00:00:00.000Z"),
      pausedHasChanges: false,
    });

    await expect(
      service.submitOfferForReview(owner as never, "offer-1", {}),
    ).rejects.toThrow(
      "هذا العرض منتهي. حدّث تاريخ النهاية إلى تاريخ اليوم أو تاريخ لاحق قبل إرساله للمراجعة.",
    );
    expect(deal.update).not.toHaveBeenCalled();
  });

  it("rejects reactivation when the paused offer is no longer publishable", async () => {
    const { deal, service } = createService("paused", false);

    await expect(
      service.updateOfferStatus(owner as never, "offer-1", { status: "active" }, {}),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(deal.update).not.toHaveBeenCalled();
  });

  it("rejects direct reactivation for an expired paused offer", async () => {
    const { deal, service, serviceInternals } = createService("paused", false);
    serviceInternals.getOwnedOffer.mockResolvedValue({
      id: "offer-1",
      status: "paused",
      pausedHasChanges: false,
      endDate: new Date("2000-01-01T00:00:00.000Z"),
      startDate: new Date("1999-01-01T00:00:00.000Z"),
    });

    await expect(
      service.updateOfferStatus(owner as never, "offer-1", { status: "active" }, {}),
    ).rejects.toThrow("يجب تحديث تاريخ العرض قبل إرساله للمراجعة.");
    expect(deal.update).not.toHaveBeenCalled();
  });

  it("rejects direct reactivation after a paused offer was edited", async () => {
    const { deal, service, serviceInternals } = createService("paused");
    serviceInternals.getOwnedOffer.mockResolvedValue({
      id: "offer-1",
      status: "paused",
      pausedHasChanges: true,
      endDate: new Date("2026-12-31T00:00:00.000Z"),
    });

    await expect(
      service.updateOfferStatus(owner as never, "offer-1", { status: "active" }, {}),
    ).rejects.toThrow("تم تعديل العرض. أرسله للمراجعة قبل إعادة نشره.");
    expect(deal.update).not.toHaveBeenCalled();
  });

  it("marks paused offer media edits as unpublished changes", async () => {
    const { deal, service } = createService("paused");

    await service.updateOfferMedia(owner as never, "offer-1", { imageId: "media-1" }, {});

    expect(deal.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ pausedHasChanges: true }),
      }),
    );
  });

  it("rejects reactivation for a paused offer on an inactive branch", async () => {
    const { deal, prisma, service, serviceInternals } = createService("paused", false);
    serviceInternals.getOwnedOffer.mockResolvedValue({
      id: "offer-1",
      status: "paused",
      pausedHasChanges: false,
      scope: "branch",
      branchId: "inactive-branch",
      storeId: "store-1",
      categoryId: "category-1",
      startDate: new Date("2026-08-01T00:00:00.000Z"),
      endDate: new Date("2026-12-31T00:00:00.000Z"),
    });
    prisma.branch.findUnique.mockResolvedValue({ status: "inactive" });

    await expect(
      service.updateOfferStatus(owner as never, "offer-1", { status: "active" }, {}),
    ).rejects.toThrow("لا يمكن إعادة تنشيط العرض لأن الفرع المحدد غير نشط.");
    expect(deal.update).not.toHaveBeenCalled();
  });

  it("rejects invalid status transitions", async () => {
    const { service } = createService("draft");

    await expect(
      service.updateOfferStatus(owner as never, "offer-1", { status: "active" }, {}),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it("rejects staff status mutations", async () => {
    const { service } = createService("active");

    await expect(
      service.updateOfferStatus(
        { ...owner, role: "merchant_staff" } as never,
        "offer-1",
        { status: "paused", reason: "OUT_OF_STOCK" },
        {},
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
