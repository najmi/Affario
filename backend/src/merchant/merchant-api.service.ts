import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { AuditLogsService } from "../audit-logs/audit-logs.service";
import { EngagementService } from "../engagement/engagement.service";
import { MerchantReportService, ReportPeriod } from "../engagement/merchant-report.service";
import { AuthPrincipal } from "../common/types/auth-principal";
import { PrismaService } from "../database/prisma.service";
import { OfferPublishingService } from "../offers/offer-publishing.service";
import {
  OfferMediaDto,
  ProcessStoreMediaDto,
  StoreMediaDto,
} from "../media/dto/media.dto";
import { MediaService } from "../media/media.service";
import {
  BranchMutationDto,
  OfferMutationDto,
  OfferStatusDto,
  PartialBranchMutationDto,
  PartialOfferMutationDto,
  StoreProfileMutationDto,
} from "./dto/merchant-api.dto";
import { tripoliToday } from "../common/time/tripoli-date";

interface RequestContext {
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
}

interface MerchantAssignment {
  merchantUserId: string;
  storeId: string;
  storeRole: string;
}

const startDateBeforeTodayMessage =
  'لا يمكن أن يكون تاريخ بداية العرض قبل تاريخ اليوم.';
const endDateBeforeTodayMessage =
  'لا يمكن أن يكون تاريخ نهاية العرض قبل تاريخ اليوم.';
const endDateBeforeStartMessage =
  'يجب أن يكون تاريخ نهاية العرض مساويًا لتاريخ البداية أو بعده.';
const expiredOfferReviewMessage =
  'هذا العرض منتهي. حدّث تاريخ النهاية إلى تاريخ اليوم أو تاريخ لاحق قبل إرساله للمراجعة.';

const merchantRoles = ["merchant_owner", "merchant_staff"];
const subcategoryCategoryMismatchMessage =
  "التصنيف الفرعي لا يتبع التصنيف الرئيسي المحدد.";
const createCategoryMismatchMessage = "لا يمكن إنشاء عرض خارج فئة المتجر.";
const updateCategoryMismatchMessage =
  "لا يمكن تعديل العرض إلى فئة لا تتبع المتجر.";
const missingStoreCategoryMessage = "لا يمكن إنشاء عرض قبل تحديد فئة المتجر.";
const publicPauseReasons = new Set([
  "OUT_OF_STOCK",
  "TEMPORARILY_UNAVAILABLE",
  "UPDATING_OFFER",
  "BACK_SOON",
  "PAUSED_BY_STORE",
]);

function isPublicPauseReason(value?: string): value is string {
  return value !== undefined && publicPauseReasons.has(value);
}

@Injectable()
export class MerchantApiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
    private readonly publishing: OfferPublishingService,
    private readonly media: MediaService,
    private readonly engagement: EngagementService,
    private readonly reports: MerchantReportService,
  ) {}

  async getMe(user: AuthPrincipal) {
    const assignment = await this.getAssignment(user);
    const [merchant, store] = await Promise.all([
      this.prisma.merchantUser.findUniqueOrThrow({ where: { id: user.id } }),
      this.prisma.store.findUniqueOrThrow({
        where: { id: assignment.storeId },
      }),
    ]);

    return {
      id: merchant.id,
      email: merchant.email,
      phone: merchant.phone,
      name: merchant.name,
      status: merchant.status,
      role: user.role,
      storeRole: assignment.storeRole,
      permissions: user.permissions,
      store: this.storeResponse(store),
    };
  }

  async getStore(user: AuthPrincipal) {
    const assignment = await this.getAssignment(user);
    const store = await this.prisma.store.findUniqueOrThrow({
      where: { id: assignment.storeId },
    });
    const branchCount = await this.prisma.branch.count({
      where: { storeId: assignment.storeId, status: "active" },
    });

    return { ...(await this.storeMediaResponse(store)), branchCount };
  }

  async performance(user: AuthPrincipal) {
    const assignment = await this.getAssignment(user);
    return this.engagement.totalsForStore(assignment.storeId);
  }

  async report(user: AuthPrincipal, days: ReportPeriod) {
    const assignment = await this.getAssignment(user);
    return this.reports.report(assignment.storeId, days);
  }

  async recordVisit(user: AuthPrincipal, offerId?: string) {
    const assignment = await this.getAssignment(user);
    return this.reports.recordSelfReportedVisit(assignment.storeId, user.id, offerId);
  }

  async undoVisit(user: AuthPrincipal) {
    const assignment = await this.getAssignment(user);
    return this.reports.undoSelfReportedVisit(assignment.storeId, user.id);
  }

  async todayVisits(user: AuthPrincipal) {
    const assignment = await this.getAssignment(user);
    return { todayCount: await this.reports.todaySelfReportedVisits(assignment.storeId) };
  }

  async updateStore(
    user: AuthPrincipal,
    body: StoreProfileMutationDto,
    context: RequestContext,
  ) {
    this.assertOwner(user);
    const assignment = await this.getAssignment(user);
    const existing = await this.prisma.store.findUniqueOrThrow({
      where: { id: assignment.storeId },
    });
    const updated = await this.prisma.store.update({
      where: { id: assignment.storeId },
      data: body,
    });
    await this.record(
      user,
      context,
      "store_profile_updated",
      "store",
      updated.id,
      this.storeResponse(existing),
      this.storeResponse(updated),
    );
    return this.storeMediaResponse(updated);
  }

  async updateStoreMedia(
    user: AuthPrincipal,
    body: StoreMediaDto,
    context: RequestContext,
  ) {
    this.assertOwner(user);
    if (body.logoImageId === undefined && body.coverImageId === undefined) {
      throw new BadRequestException();
    }
    const assignment = await this.getAssignment(user);
    const existing = await this.prisma.store.findUniqueOrThrow({
      where: { id: assignment.storeId },
    });
    if (body.logoImageId) {
      await this.media.assertLinkableMedia(
        user,
        body.logoImageId,
        "store_logo",
      );
    }
    if (body.coverImageId) {
      await this.media.assertLinkableMedia(
        user,
        body.coverImageId,
        "store_cover",
      );
    }
    const data: Prisma.StoreUpdateInput = {};
    if (body.logoImageId !== undefined) data.logoImageId = body.logoImageId;
    if (body.coverImageId !== undefined) data.coverImageId = body.coverImageId;
    const updated = await this.prisma.store.update({
      where: { id: assignment.storeId },
      data,
    });
    const unlinkedSlots = [
      ...(body.logoImageId === null ? ["logo"] : []),
      ...(body.coverImageId === null ? ["cover"] : []),
    ];
    await this.media.record(
      user,
      context,
      unlinkedSlots.length ? "store_media_unlinked" : "store_media_updated",
      "store",
      updated.id,
      {
        logoImageId: updated.logoImageId,
        coverImageId: updated.coverImageId,
        unlinkedSlots,
      },
    );
    return {
      ...(await this.storeMediaResponse(updated)),
      previousLogoImageId: existing.logoImageId,
      previousCoverImageId: existing.coverImageId,
    };
  }

  async processStoreMedia(
    user: AuthPrincipal,
    body: ProcessStoreMediaDto,
    context: RequestContext,
  ) {
    this.assertOwner(user);
    const assignment = await this.getAssignment(user);
    const result = await this.media.processStoreMedia(
      user,
      assignment.storeId,
      body,
    );
    await this.media.record(
      user,
      context,
      "store_media_processed",
      "store",
      assignment.storeId,
      {
        purpose: body.purpose,
        sourceMediaId: body.sourceMediaId,
        mainMediaId: result.main.id,
        variantMediaId: result.variant.id,
      },
    );
    const [logo, cover] = await Promise.all([
      this.media.storeMediaUrls(result.store.logoImageId, "store_logo"),
      this.media.storeMediaUrls(result.store.coverImageId, "store_cover"),
    ]);
    return {
      ...this.storeResponse(result.store),
      logoImageUrl: logo.mainUrl,
      logoThumbnailUrl: logo.variantUrl,
      coverImageUrl: cover.mainUrl,
      coverCardImageUrl: cover.variantUrl,
    };
  }

  async listBranches(user: AuthPrincipal) {
    const assignment = await this.getAssignment(user);
    const branches = await this.prisma.branch.findMany({
      where: { storeId: assignment.storeId },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    });

    return branches.map((branch) => this.branchResponse(branch));
  }

  async createBranch(
    user: AuthPrincipal,
    body: BranchMutationDto,
    context: RequestContext,
  ) {
    this.assertOwner(user);
    const assignment = await this.getAssignment(user);
    await this.assertCityArea(body.cityId, body.areaId);

    const branch = await this.prisma.branch.create({
      data: {
        storeId: assignment.storeId,
        name: body.name,
        cityId: body.cityId,
        areaId: body.areaId ?? null,
        address: body.address,
        latitude: this.decimal(body.latitude),
        longitude: this.decimal(body.longitude),
        phone: body.phone,
        whatsapp: body.whatsapp,
        openingHours: body.openingHours,
        status: "active",
      },
    });
    await this.record(
      user,
      context,
      "branch_created",
      "branch",
      branch.id,
      null,
      this.branchResponse(branch),
    );
    return this.branchResponse(branch);
  }

  async updateBranch(
    user: AuthPrincipal,
    id: string,
    body: PartialBranchMutationDto,
    context: RequestContext,
  ) {
    this.assertOwner(user);
    const existing = await this.getOwnedBranch(user, id);
    const cityId = body.cityId ?? existing.cityId;
    const areaId = Object.prototype.hasOwnProperty.call(body, "areaId")
      ? (body.areaId ?? null)
      : existing.areaId;
    await this.assertCityArea(cityId, areaId);

    const updated = await this.prisma.branch.update({
      where: { id },
      data: {
        name: body.name,
        cityId,
        areaId,
        address: body.address,
        latitude: this.decimal(body.latitude),
        longitude: this.decimal(body.longitude),
        phone: body.phone,
        whatsapp: body.whatsapp,
        openingHours: body.openingHours,
      },
    });
    await this.record(
      user,
      context,
      "branch_updated",
      "branch",
      id,
      this.branchResponse(existing),
      this.branchResponse(updated),
    );
    return this.branchResponse(updated);
  }

  async disableBranch(
    user: AuthPrincipal,
    id: string,
    context: RequestContext,
  ) {
    this.assertOwner(user);
    const existing = await this.getOwnedBranch(user, id);
    const updated = await this.prisma.branch.update({
      where: { id },
      data: { status: "inactive" },
    });
    await this.record(
      user,
      context,
      "branch_disabled",
      "branch",
      id,
      this.branchResponse(existing),
      this.branchResponse(updated),
    );
    return this.branchResponse(updated);
  }

  async activateBranch(
    user: AuthPrincipal,
    id: string,
    context: RequestContext,
  ) {
    this.assertOwner(user);
    const existing = await this.getOwnedBranch(user, id);
    const updated = await this.prisma.branch.update({
      where: { id },
      data: { status: "active" },
    });
    await this.record(
      user,
      context,
      "branch_activated",
      "branch",
      id,
      this.branchResponse(existing),
      this.branchResponse(updated),
    );
    return this.branchResponse(updated);
  }

  async listOffers(user: AuthPrincipal) {
    await this.publishing.markExpiredOffers();
    const assignment = await this.getAssignment(user);
    const deals = await this.prisma.deal.findMany({
      where: { storeId: assignment.storeId, status: { not: "archived" } },
      orderBy: { createdAt: "desc" },
    });

    return Promise.all(deals.map((deal) => this.offerResponse(deal)));
  }

  async getOffer(user: AuthPrincipal, id: string) {
    await this.publishing.markExpiredOffers();
    return this.offerResponse(await this.getOwnedOffer(user, id));
  }

  async createOffer(
    user: AuthPrincipal,
    body: OfferMutationDto,
    context: RequestContext,
  ) {
    this.assertOwner(user);
    const assignment = await this.getAssignment(user);
    await this.assertOfferCategoryMatchesStore(
      body.categoryId,
      assignment.storeId,
      createCategoryMismatchMessage,
    );
    await this.assertOfferInput(body, assignment.storeId);
    const scope = this.resolveOfferScope(body.scope, body.branchId);

    const deal = await this.prisma.deal.create({
      data: {
        storeId: assignment.storeId,
        branchId: body.branchId,
        scope,
        createdByMerchantUserId: user.id,
        title: body.title,
        description: body.description,
        categoryId: body.categoryId,
        subcategoryId: body.subcategoryId ?? null,
        areaId: null,
        discountType: body.discountType,
        discountValue: this.decimal(body.discountValue),
        displayDiscountLabel: body.displayDiscountLabel,
        priceBefore: this.decimal(body.priceBefore),
        priceAfter: this.decimal(body.priceAfter),
        startDate: new Date(body.startDate),
        endDate: new Date(body.endDate),
        terms: body.terms,
        availabilityNote: body.availabilityNote,
        status: "draft",
      },
    });
    const response = await this.offerResponse(deal);
    await this.record(
      user,
      context,
      "offer_created",
      "deal",
      deal.id,
      null,
      response,
    );
    return response;
  }

  async updateOffer(
    user: AuthPrincipal,
    id: string,
    body: PartialOfferMutationDto,
    context: RequestContext,
  ) {
    this.assertOwner(user);
    const existing = await this.getOwnedOffer(user, id);
    if (!["draft", "rejected", "paused"].includes(existing.status)) {
      throw new ConflictException();
    }
    const assignment = await this.getAssignment(user);
    if (body.categoryId !== undefined) {
      await this.assertOfferCategoryMatchesStore(
        body.categoryId,
        assignment.storeId,
        updateCategoryMismatchMessage,
      );
    }
    const subcategoryId = this.updateSubcategoryId(existing, body);
    const effectiveInput = {
      ...this.offerToInput(existing),
      ...body,
      subcategoryId: subcategoryId ?? undefined,
    };
    await this.assertOfferInput(
      effectiveInput,
      assignment.storeId,
      existing,
    );
    const scope = this.resolveOfferScope(
      effectiveInput.scope,
      effectiveInput.branchId,
    );

    const updated = await this.prisma.deal.update({
      where: { id },
      data: {
        branchId: body.branchId === undefined ? undefined : body.branchId,
        scope: body.scope === undefined ? undefined : scope,
        title: body.title,
        description: body.description,
        categoryId: body.categoryId,
        subcategoryId,
        discountType: body.discountType,
        discountValue: this.decimal(body.discountValue),
        displayDiscountLabel: body.displayDiscountLabel,
        priceBefore: this.decimal(body.priceBefore),
        priceAfter: this.decimal(body.priceAfter),
        startDate: body.startDate ? new Date(body.startDate) : undefined,
        endDate: body.endDate ? new Date(body.endDate) : undefined,
        terms: body.terms,
        availabilityNote: body.availabilityNote,
        status: existing.status === "rejected" ? "draft" : undefined,
        pausedHasChanges:
          existing.status === "paused" ? true : undefined,
        updatedAt: new Date(),
      },
    });
    const oldValue = await this.offerResponse(existing);
    const response = await this.offerResponse(updated);
    await this.record(
      user,
      context,
      "offer_updated",
      "deal",
      id,
      oldValue,
      response,
    );
    return response;
  }

  async archiveDraftOffer(
    user: AuthPrincipal,
    id: string,
    context: RequestContext,
  ) {
    this.assertOwner(user);
    const existing = await this.getOwnedOffer(user, id);
    const normalizedStatus =
      existing.status === "expired" || existing.endDate < this.today()
        ? "expired"
        : existing.status;
    if (!["draft", "rejected", "expired"].includes(normalizedStatus)) {
      throw new ConflictException();
    }

    const updated = await this.prisma.deal.update({
      where: { id },
      data: { status: "archived", updatedAt: new Date() },
    });
    await this.record(
      user,
      context,
      "offer_draft_deleted",
      "deal",
      id,
      { status: existing.status },
      { status: updated.status },
    );
    return { id, status: updated.status };
  }

  async submitOfferForReview(
    user: AuthPrincipal,
    id: string,
    context: RequestContext,
  ) {
    this.assertOwner(user);
    const existing = await this.getOwnedOffer(user, id);
    const pausedWasEdited =
      existing.status === "paused" && existing.pausedHasChanges;
    if (existing.status !== "draft" && !pausedWasEdited) {
      throw new ConflictException();
    }
    if (existing.endDate < this.today()) {
      throw new ConflictException(expiredOfferReviewMessage);
    }

    const updated = await this.prisma.deal.update({
      where: { id },
      data: {
        status: "pending_review",
        rejectionReason: null,
        merchantVisibleReviewNote: null,
        reviewedByAdminUserId: null,
        pauseReason: null,
        pausedAt: null,
        pausedHasChanges: false,
        updatedAt: new Date(),
      },
    });
    await this.record(
      user,
      context,
      "offer_submitted_for_review",
      "deal",
      id,
      { status: existing.status },
      { status: updated.status },
    );
    return this.offerResponse(updated);
  }

  async updateOfferMedia(
    user: AuthPrincipal,
    id: string,
    body: OfferMediaDto,
    context: RequestContext,
  ) {
    this.assertOwner(user);
    const existing = await this.getOwnedOffer(user, id);
    if (!["draft", "rejected", "paused"].includes(existing.status)) {
      throw new ConflictException();
    }
    const media = await this.media.assertLinkableMedia(
      user,
      body.imageId,
      "offer_image",
    );
    await this.prisma.$transaction([
      this.prisma.dealImage.deleteMany({ where: { dealId: id } }),
      this.prisma.dealImage.create({
        data: {
          dealId: id,
          mediaAssetId: media.id,
          uploadedByMerchantUserId: user.id,
          originalFilename: media.originalFilename,
          sanitizedFilename: media.sanitizedFilename,
          mimeType: media.mimeType,
          fileSizeBytes: media.fileSizeBytes,
          width: media.width,
          height: media.height,
          storageProvider: media.storageProvider,
          storageKey: media.storageKey,
          imageUrl: media.imageUrl,
          status: "uploaded",
        },
      }),
      this.prisma.deal.update({
        where: { id },
        data: {
          pausedHasChanges:
            existing.status === "paused" ? true : undefined,
          updatedAt: new Date(),
        },
      }),
    ]);
    await this.media.record(user, context, "offer_media_updated", "deal", id, {
      imageId: media.id,
    });
    return this.offerResponse(await this.getOwnedOffer(user, id));
  }

  async updateOfferStatus(
    user: AuthPrincipal,
    id: string,
    body: OfferStatusDto,
    context: RequestContext,
  ) {
    this.assertOwner(user);
    await this.publishing.markExpiredOffers();
    const existing = await this.getOwnedOffer(user, id);
    if (!["paused", "active"].includes(body.status)) {
      await this.record(
        user,
        context,
        "merchant_attempted_forbidden_status_change",
        "deal",
        id,
        { status: existing.status },
        { status: body.status },
      );
      throw new ForbiddenException();
    }

    const isPause = body.status === "paused" && existing.status === "active";
    const isReactivate =
      body.status === "active" && existing.status === "paused";
    if (!isPause && !isReactivate) {
      await this.record(
        user,
        context,
        "merchant_attempted_forbidden_status_change",
        "deal",
        id,
        { status: existing.status },
        { status: body.status },
      );
      throw new ConflictException();
    }

    if (isPause && !isPublicPauseReason(body.reason)) {
      throw new BadRequestException("يرجى اختيار سبب إيقاف صالح.");
    }

    if (isReactivate) {
      const eligibility = await this.reactivationEligibility(existing);
      if (!eligibility.canReactivate) {
        throw new ConflictException(eligibility.reason);
      }
    }

    const statusChangedAt = new Date();
    const updated = await this.prisma.deal.update({
      where: { id },
      data: {
        status: body.status,
        pauseReason: isPause ? body.reason : null,
        pausedAt: isPause ? statusChangedAt : null,
        pausedHasChanges: false,
        updatedAt: statusChangedAt,
      },
    });
    await this.record(
      user,
      context,
      "offer_status_changed",
      "deal",
      id,
      { status: existing.status },
      { status: updated.status },
    );
    return this.offerResponse(updated);
  }

  private async getAssignment(
    user: AuthPrincipal,
  ): Promise<MerchantAssignment> {
    if (user.type !== "merchant" || !merchantRoles.includes(user.role)) {
      throw new ForbiddenException();
    }

    const assignment = await this.prisma.merchantUserStore.findFirst({
      where: {
        merchantUserId: user.id,
        status: "active",
      },
      orderBy: { createdAt: "asc" },
    });
    if (!assignment) {
      throw new ForbiddenException();
    }

    return {
      merchantUserId: assignment.merchantUserId,
      storeId: assignment.storeId,
      storeRole: assignment.role,
    };
  }

  private assertOwner(user: AuthPrincipal): void {
    if (user.role !== "merchant_owner") {
      throw new ForbiddenException();
    }
  }

  private async getOwnedBranch(user: AuthPrincipal, id: string) {
    const assignment = await this.getAssignment(user);
    const branch = await this.prisma.branch.findFirst({
      where: { id, storeId: assignment.storeId },
    });
    if (!branch) {
      await this.record(
        user,
        {},
        "unauthorized_ownership_access_attempt",
        "branch",
        id,
        null,
        null,
      );
      throw new NotFoundException();
    }
    return branch;
  }

  private async getOwnedOffer(user: AuthPrincipal, id: string) {
    const assignment = await this.getAssignment(user);
    const deal = await this.prisma.deal.findFirst({
      where: { id, storeId: assignment.storeId },
    });
    if (!deal) {
      await this.record(
        user,
        {},
        "unauthorized_ownership_access_attempt",
        "deal",
        id,
        null,
        null,
      );
      throw new NotFoundException();
    }
    return deal;
  }

  private async assertCityArea(
    cityId: string,
    areaId?: string | null,
  ): Promise<void> {
    const [city, area, cityArea] = await Promise.all([
      this.prisma.city.findFirst({ where: { id: cityId, status: "active" } }),
      areaId
        ? this.prisma.area.findFirst({
            where: { id: areaId, cityId, status: "active" },
          })
        : null,
      this.prisma.area.findFirst({ where: { cityId, status: "active" } }),
    ]);
    if (!city || (areaId && !area)) {
      throw new BadRequestException();
    }
    if (!areaId && cityArea) {
      throw new BadRequestException("المنطقة مطلوبة.");
    }
  }

  private async assertOfferInput(
    body: OfferMutationDto | PartialOfferMutationDto,
    storeId: string,
    existing?: { startDate: Date; endDate: Date },
  ): Promise<void> {
    if (!body.title || !body.categoryId || !body.startDate || !body.endDate) {
      throw new BadRequestException();
    }
    this.assertOfferScope(body.scope, body.branchId);
    const start = new Date(body.startDate);
    const end = new Date(body.endDate);
    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime())
    ) {
      throw new BadRequestException();
    }
    const startDay = this.dateOnly(start);
    const endDay = this.dateOnly(end);
    const today = this.today();
    const startDateChanged =
      !existing || startDay.getTime() !== this.dateOnly(existing.startDate).getTime();
    const endDateChanged =
      !existing || endDay.getTime() !== this.dateOnly(existing.endDate).getTime();
    if (startDateChanged && startDay < today) {
      throw new BadRequestException(startDateBeforeTodayMessage);
    }
    if (endDateChanged && endDay < today) {
      throw new BadRequestException(endDateBeforeTodayMessage);
    }
    if (endDay < startDay) {
      throw new BadRequestException(endDateBeforeStartMessage);
    }
    if (
      body.discountType === "percentage" &&
      body.discountValue &&
      body.discountValue > 100
    ) {
      throw new BadRequestException();
    }
    if (
      typeof body.priceBefore === "number" &&
      typeof body.priceAfter === "number" &&
      body.priceAfter >= body.priceBefore
    ) {
      throw new BadRequestException();
    }

    const category = await this.prisma.category.findFirst({
      where: { id: body.categoryId, status: "active" },
    });
    if (!category) {
      throw new BadRequestException();
    }
    if (body.subcategoryId) {
      const subcategory = await this.prisma.subcategory.findFirst({
        where: {
          id: body.subcategoryId,
          categoryId: body.categoryId,
          status: "active",
        },
      });
      if (!subcategory) {
        throw new BadRequestException(subcategoryCategoryMismatchMessage);
      }
    }
    if (body.branchId) {
      const branch = await this.prisma.branch.findFirst({
        where: { id: body.branchId, storeId },
      });
      if (!branch) {
        throw new NotFoundException();
      }
    }
  }

  private resolveOfferScope(scope: string | undefined, branchId: string | null | undefined): string {
    return scope ?? (branchId ? "branch" : "store");
  }

  private assertOfferScope(
    scope: string | undefined,
    branchId: string | null | undefined,
  ): void {
    const resolvedScope = this.resolveOfferScope(scope, branchId);
    if (resolvedScope === "branch" && !branchId) {
      throw new BadRequestException("يجب تحديد فرع للعروض الخاصة بالفرع.");
    }
    if (resolvedScope === "store" && branchId) {
      throw new BadRequestException("لا يمكن ربط عرض المتجر بفرع محدد.");
    }
  }

  private async assertOfferCategoryMatchesStore(
    categoryId: string,
    storeId: string,
    mismatchMessage: string,
  ): Promise<void> {
    const store = await this.prisma.store.findUnique({
      where: { id: storeId },
      select: { categoryId: true },
    });
    if (!store?.categoryId) {
      throw new BadRequestException(missingStoreCategoryMessage);
    }
    if (store.categoryId !== categoryId) {
      throw new BadRequestException(mismatchMessage);
    }
  }

  private offerToInput(
    deal: Awaited<ReturnType<PrismaService["deal"]["findFirstOrThrow"]>>,
  ): OfferMutationDto {
    return {
      title: deal.title,
      description: deal.description ?? undefined,
      categoryId: deal.categoryId,
      subcategoryId: deal.subcategoryId ?? undefined,
      branchId: deal.branchId ?? undefined,
      scope: deal.scope,
      discountType: deal.discountType ?? undefined,
      discountValue: this.optionalNumber(deal.discountValue),
      displayDiscountLabel: deal.displayDiscountLabel ?? undefined,
      priceBefore: this.optionalNumber(deal.priceBefore),
      priceAfter: this.optionalNumber(deal.priceAfter),
      startDate: deal.startDate.toISOString(),
      endDate: deal.endDate.toISOString(),
      terms: deal.terms ?? undefined,
      availabilityNote: deal.availabilityNote ?? undefined,
    };
  }

  private updateSubcategoryId(
    existing: Awaited<ReturnType<PrismaService["deal"]["findFirstOrThrow"]>>,
    body: PartialOfferMutationDto,
  ): string | null | undefined {
    if (Object.prototype.hasOwnProperty.call(body, "subcategoryId")) {
      return body.subcategoryId ?? null;
    }
    if (body.categoryId && body.categoryId !== existing.categoryId) {
      return null;
    }
    return undefined;
  }

  private storeResponse(
    store: Awaited<ReturnType<PrismaService["store"]["findUniqueOrThrow"]>>,
  ) {
    return {
      id: store.id,
      nameAr: store.nameAr,
      normalizedName: store.normalizedName,
      categoryId: store.categoryId,
      description: store.description,
      cityId: store.cityId,
      areaId: store.areaId,
      address: store.address,
      latitude: this.number(store.latitude),
      longitude: this.number(store.longitude),
      phone: store.phone,
      whatsapp: store.whatsapp,
      openingHours: store.openingHours,
      status: store.status,
      isFeatured: store.isFeatured,
      logoImageId: store.logoImageId,
      coverImageId: store.coverImageId,
    };
  }

  private async storeMediaResponse(
    store: Awaited<ReturnType<PrismaService["store"]["findUniqueOrThrow"]>>,
  ) {
    const [logo, cover] = await Promise.all([
      this.media.storeMediaUrls(store.logoImageId, "store_logo"),
      this.media.storeMediaUrls(store.coverImageId, "store_cover"),
    ]);
    return {
      ...this.storeResponse(store),
      logoImageUrl: logo.mainUrl,
      logoThumbnailUrl: logo.variantUrl,
      coverImageUrl: cover.mainUrl,
      coverCardImageUrl: cover.variantUrl,
    };
  }

  private branchResponse(
    branch: Awaited<ReturnType<PrismaService["branch"]["findFirstOrThrow"]>>,
  ) {
    return {
      id: branch.id,
      storeId: branch.storeId,
      name: branch.name,
      cityId: branch.cityId,
      areaId: branch.areaId,
      address: branch.address,
      latitude: this.number(branch.latitude),
      longitude: this.number(branch.longitude),
      phone: branch.phone,
      whatsapp: branch.whatsapp,
      openingHours: branch.openingHours,
      status: branch.status,
      createdAt: branch.createdAt.toISOString(),
      updatedAt: branch.updatedAt.toISOString(),
    };
  }

  private async offerResponse(
    deal: Awaited<ReturnType<PrismaService["deal"]["findFirstOrThrow"]>>,
  ) {
    const [image, reactivation] = await Promise.all([
      this.primaryOfferImage(deal.id),
      deal.status === "paused"
        ? this.reactivationEligibility(deal)
        : Promise.resolve(null),
    ]);
    return {
      id: deal.id,
      storeId: deal.storeId,
      branchId: deal.branchId,
      scope: deal.scope,
      title: deal.title,
      description: deal.description,
      categoryId: deal.categoryId,
      subcategoryId: deal.subcategoryId,
      discountType: deal.discountType,
      discountValue: this.number(deal.discountValue),
      displayDiscountLabel: deal.displayDiscountLabel,
      priceBefore: this.number(deal.priceBefore),
      priceAfter: this.number(deal.priceAfter),
      startDate: deal.startDate.toISOString().slice(0, 10),
      endDate: deal.endDate.toISOString().slice(0, 10),
      terms: deal.terms,
      availabilityNote: deal.availabilityNote,
      status: deal.status,
      pauseReason: deal.pauseReason,
      pausedAt: deal.pausedAt?.toISOString() ?? null,
      pausedHasChanges: deal.pausedHasChanges,
      canReactivate: reactivation?.canReactivate ?? false,
      reactivationBlockReason: reactivation?.canReactivate
        ? null
        : (reactivation?.reason ?? null),
      rejectionReason: deal.rejectionReason,
      merchantVisibleReviewNote: deal.merchantVisibleReviewNote,
      reviewedByAdminUserId: deal.reviewedByAdminUserId,
      imageId: image.imageId,
      imageUrl: image.imageUrl,
      createdAt: deal.createdAt.toISOString(),
      updatedAt: deal.updatedAt.toISOString(),
    };
  }

  private async reactivationEligibility(
    deal: Awaited<ReturnType<PrismaService["deal"]["findFirstOrThrow"]>>,
  ): Promise<{ canReactivate: boolean; reason: string }> {
    if (deal.pausedHasChanges) {
      return {
        canReactivate: false,
        reason: "تم تعديل العرض. أرسله للمراجعة قبل إعادة نشره.",
      };
    }

    const publishability = await this.publishing.activationWhere();
    const eligible = await this.prisma.deal.findFirst({
      where: { id: deal.id, ...publishability },
      select: { id: true },
    });
    if (eligible) {
      return { canReactivate: true, reason: "" };
    }

    const today = this.today();
    if (deal.endDate < today) {
      return {
        canReactivate: false,
        reason: "يجب تحديث تاريخ العرض قبل إرساله للمراجعة.",
      };
    }
    if (deal.startDate > today) {
      return {
        canReactivate: false,
        reason: "لا يمكن إعادة تنشيط العرض قبل تاريخ بدايته.",
      };
    }

    const [store, category, branch] = await Promise.all([
      this.prisma.store.findUnique({
        where: { id: deal.storeId },
        select: { status: true },
      }),
      this.prisma.category.findUnique({
        where: { id: deal.categoryId },
        select: { status: true },
      }),
      deal.scope === "branch" && deal.branchId
        ? this.prisma.branch.findUnique({
            where: { id: deal.branchId },
            select: { status: true },
          })
        : Promise.resolve(null),
    ]);
    if (branch?.status !== undefined && branch.status !== "active") {
      return {
        canReactivate: false,
        reason: "لا يمكن إعادة تنشيط العرض لأن الفرع المحدد غير نشط.",
      };
    }
    if (store?.status !== "active") {
      return {
        canReactivate: false,
        reason: "لا يمكن إعادة تنشيط العرض لأن المتجر غير نشط.",
      };
    }
    if (category?.status !== "active") {
      return {
        canReactivate: false,
        reason: "لا يمكن إعادة تنشيط العرض لأن تصنيفه غير نشط.",
      };
    }
    return {
      canReactivate: false,
      reason: "لا يمكن إعادة تنشيط العرض لأن بيانات النشر لم تعد صالحة.",
    };
  }

  private async primaryOfferImage(
    dealId: string,
  ): Promise<{ imageId: string | null; imageUrl: string | null }> {
    const image = await this.prisma.dealImage.findFirst({
      where: { dealId, status: "uploaded" },
      orderBy: { createdAt: "desc" },
      select: { mediaAssetId: true, imageUrl: true },
    });
    return {
      imageId: image?.mediaAssetId ?? null,
      imageUrl: image?.imageUrl ?? null,
    };
  }

  private today(): Date {
    return tripoliToday();
  }

  private dateOnly(value: Date): Date {
    return new Date(
      Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()),
    );
  }

  private decimal(
    value: number | null | undefined,
  ): Prisma.Decimal | null | undefined {
    return value === undefined
      ? undefined
      : value === null
        ? null
        : new Prisma.Decimal(value);
  }

  private number(value: Prisma.Decimal | null): number | null;
  private number(
    value: Prisma.Decimal | null | undefined,
  ): number | null | undefined;
  private number(
    value: Prisma.Decimal | null | undefined,
  ): number | null | undefined {
    if (value === null || value === undefined) {
      return value;
    }
    return Number(value);
  }

  private optionalNumber(value: Prisma.Decimal | null): number | undefined {
    return value === null ? undefined : Number(value);
  }

  private async record(
    principal: AuthPrincipal,
    context: RequestContext,
    action: string,
    entityType: string,
    entityId: string,
    oldValue: Prisma.InputJsonObject | null,
    newValue: Prisma.InputJsonObject | null,
  ): Promise<void> {
    await this.auditLogs.recordMerchantAction({
      action,
      principal,
      entityType,
      entityId,
      oldValue,
      newValue,
      requestId: context.requestId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });
  }
}
