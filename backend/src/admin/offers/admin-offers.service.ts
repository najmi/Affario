import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { AuthPrincipal } from '../../common/types/auth-principal';
import { PrismaService } from '../../database/prisma.service';
import { OfferPublishingService } from '../../offers/offer-publishing.service';
import { AdminOfferQueueQueryDto } from './dto/admin-offer.dto';

interface RequestContext {
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AdminOffersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
    private readonly publishing: OfferPublishingService,
  ) {}

  async reviewQueue(query: AdminOfferQueueQueryDto) {
    await this.publishing.markExpiredOffers();
    const where = await this.queueWhere(query);
    const [total, deals] = await Promise.all([
      this.prisma.deal.count({ where }),
      this.prisma.deal.findMany({
        where,
        orderBy: { updatedAt: 'asc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return {
      items: await Promise.all(deals.map((deal) => this.reviewResponse(deal))),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async detail(id: string) {
    await this.publishing.markExpiredOffers();
    return this.reviewResponse(await this.getDeal(id), true);
  }

  async approve(user: AuthPrincipal, id: string, context: RequestContext) {
    this.assertAdmin(user);
    await this.publishing.markExpiredOffers();
    const existing = await this.getDeal(id);
    if (existing.status !== 'pending_review' || existing.endDate < this.today()) {
      throw new ConflictException();
    }

    const updated = await this.prisma.deal.update({
      where: { id },
      data: {
        status: 'active',
        reviewedByAdminUserId: user.id,
        rejectionReason: null,
        merchantVisibleReviewNote: null,
        updatedAt: new Date(),
      },
    });
    await this.createReviewNote(id, user.id, 'Offer approved', null, false);
    await this.record(user, context, 'offer_approved', id, existing.status, updated.status);
    return this.reviewResponse(updated, true);
  }

  async reject(user: AuthPrincipal, id: string, reason: string, context: RequestContext) {
    this.assertAdmin(user);
    const existing = await this.getDeal(id);
    if (existing.status !== 'pending_review') {
      throw new ConflictException();
    }

    const updated = await this.prisma.deal.update({
      where: { id },
      data: {
        status: 'rejected',
        reviewedByAdminUserId: user.id,
        rejectionReason: reason,
        merchantVisibleReviewNote: reason,
        updatedAt: new Date(),
      },
    });
    await this.createReviewNote(id, user.id, reason, reason, true);
    await this.record(user, context, 'offer_rejected', id, existing.status, updated.status, reason);
    return this.reviewResponse(updated, true);
  }

  async pause(user: AuthPrincipal, id: string, reason: string, context: RequestContext) {
    this.assertAdmin(user);
    await this.publishing.markExpiredOffers();
    const existing = await this.getDeal(id);
    if (!['active', 'pending_review'].includes(existing.status)) {
      throw new ConflictException();
    }

    const updated = await this.prisma.deal.update({
      where: { id },
      data: {
        status: 'paused',
        reviewedByAdminUserId: user.id,
        internalReviewNote: reason,
        updatedAt: new Date(),
      },
    });
    await this.createReviewNote(id, user.id, reason, reason, false);
    await this.record(
      user,
      context,
      'offer_paused_by_admin',
      id,
      existing.status,
      updated.status,
      reason,
    );
    return this.reviewResponse(updated, true);
  }

  async resume(user: AuthPrincipal, id: string, context: RequestContext) {
    this.assertAdmin(user);
    await this.publishing.markExpiredOffers();
    const existing = await this.getDeal(id);
    if (existing.status !== 'paused') {
      throw new ConflictException();
    }

    if (existing.pausedHasChanges) {
      const updated = await this.prisma.deal.update({
        where: { id },
        data: {
          status: 'pending_review',
          reviewedByAdminUserId: null,
          pauseReason: null,
          pausedAt: null,
          pausedHasChanges: false,
          updatedAt: new Date(),
        },
      });
      await this.createReviewNote(
        id,
        user.id,
        'Offer returned to review after paused edits',
        null,
        false,
      );
      await this.record(
        user,
        context,
        'offer_resume_sent_to_review_by_admin',
        id,
        existing.status,
        updated.status,
      );
      return this.reviewResponse(updated, true);
    }

    const eligible = await this.prisma.deal.findFirst({
      where: { id, ...(await this.publishing.activationWhere()) },
      select: { id: true },
    });
    if (!eligible) {
      throw new ConflictException();
    }

    const updated = await this.prisma.deal.update({
      where: { id },
      data: {
        status: 'active',
        reviewedByAdminUserId: user.id,
        internalReviewNote: null,
        updatedAt: new Date(),
      },
    });
    await this.createReviewNote(id, user.id, 'Offer resumed', null, false);
    await this.record(user, context, 'offer_resumed_by_admin', id, existing.status, updated.status);
    return this.reviewResponse(updated, true);
  }

  private async queueWhere(query: AdminOfferQueueQueryDto): Promise<Prisma.DealWhereInput> {
    const where: Prisma.DealWhereInput = {
      status: query.status ?? 'pending_review',
      storeId: query.storeId,
      categoryId: query.categoryId,
      startDate: query.fromDate ? { gte: new Date(query.fromDate) } : undefined,
      endDate: query.toDate ? { lte: new Date(query.toDate) } : undefined,
    };
    if (query.cityId) {
      const [stores, branches] = await Promise.all([
        this.prisma.store.findMany({ where: { cityId: query.cityId }, select: { id: true } }),
        this.prisma.branch.findMany({ where: { cityId: query.cityId }, select: { id: true } }),
      ]);
      where.OR = [
        { storeId: { in: stores.map((store) => store.id) } },
        { branchId: { in: branches.map((branch) => branch.id) } },
      ];
    }
    return where;
  }

  private async getDeal(id: string) {
    const deal = await this.prisma.deal.findUnique({ where: { id } });
    if (!deal) {
      throw new NotFoundException();
    }
    return deal;
  }

  private async reviewResponse(
    deal: Awaited<ReturnType<PrismaService['deal']['findUniqueOrThrow']>>,
    includeNotes = false,
  ) {
    const [store, branch, category, subcategory, image, reviewer, notes] = await Promise.all([
      this.prisma.store.findUnique({ where: { id: deal.storeId } }),
      deal.branchId ? this.prisma.branch.findUnique({ where: { id: deal.branchId } }) : null,
      this.prisma.category.findUnique({ where: { id: deal.categoryId } }),
      deal.subcategoryId
        ? this.prisma.subcategory.findUnique({ where: { id: deal.subcategoryId } })
        : null,
      this.prisma.dealImage.findFirst({
        where: { dealId: deal.id, status: 'uploaded' },
        orderBy: { createdAt: 'asc' },
      }),
      deal.reviewedByAdminUserId
        ? this.prisma.adminUser.findUnique({ where: { id: deal.reviewedByAdminUserId } })
        : null,
      includeNotes
        ? this.prisma.dealReviewNote.findMany({
            where: { dealId: deal.id },
            orderBy: { createdAt: 'desc' },
          })
        : [],
    ]);

    return {
      id: deal.id,
      status: deal.status,
      title: deal.title,
      description: deal.description,
      store: store ? { id: store.id, nameAr: store.nameAr, status: store.status } : null,
      branch: branch
        ? { id: branch.id, name: branch.name, cityId: branch.cityId, status: branch.status }
        : null,
      category: category
        ? { id: category.id, nameAr: category.nameAr, slug: category.slug, status: category.status }
        : null,
      subcategory: subcategory
        ? {
            id: subcategory.id,
            nameAr: subcategory.nameAr,
            slug: subcategory.slug,
            status: subcategory.status,
          }
        : null,
      scope: deal.scope,
      discountType: deal.discountType,
      discountValue: this.number(deal.discountValue),
      displayDiscountLabel: deal.displayDiscountLabel,
      priceBefore: this.number(deal.priceBefore),
      priceAfter: this.number(deal.priceAfter),
      startDate: deal.startDate.toISOString().slice(0, 10),
      endDate: deal.endDate.toISOString().slice(0, 10),
      terms: deal.terms,
      availabilityNote: deal.availabilityNote,
      rejectionReason: deal.rejectionReason,
      merchantVisibleReviewNote: deal.merchantVisibleReviewNote,
      internalReviewNote: deal.internalReviewNote,
      imageId: image?.mediaAssetId ?? null,
      imageUrl: image?.imageUrl ?? null,
      createdByMerchantUserId: deal.createdByMerchantUserId,
      reviewedBy: reviewer ? { id: reviewer.id, name: reviewer.name, email: reviewer.email } : null,
      submittedAt: deal.status === 'pending_review' ? deal.updatedAt.toISOString() : null,
      reviewedAt: notes[0]?.createdAt.toISOString() ?? null,
      reviewNotes: includeNotes
        ? notes.map((note) => ({
            id: note.id,
            note: note.note,
            reason: note.reason,
            isVisibleToMerchant: note.isVisibleToMerchant,
            createdAt: note.createdAt.toISOString(),
          }))
        : undefined,
    };
  }

  private async createReviewNote(
    dealId: string,
    adminUserId: string,
    note: string,
    reason: string | null,
    isVisibleToMerchant: boolean,
  ): Promise<void> {
    await this.prisma.dealReviewNote.create({
      data: { dealId, adminUserId, note, reason, isVisibleToMerchant },
    });
  }

  private assertAdmin(user: AuthPrincipal): void {
    if (user.type !== 'admin' || !user.permissions.includes('review_deals')) {
      throw new ForbiddenException();
    }
  }

  private async record(
    principal: AuthPrincipal,
    context: RequestContext,
    action: string,
    entityId: string,
    oldStatus: string,
    newStatus: string,
    reason?: string,
  ): Promise<void> {
    await this.auditLogs.recordAdminAction({
      action,
      principal,
      entityType: 'deal',
      entityId,
      oldValue: { status: oldStatus },
      newValue: { status: newStatus },
      reason,
      requestId: context.requestId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });
  }

  private today(): Date {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  }

  private number(value: Prisma.Decimal | null): number | null {
    return value === null ? null : Number(value);
  }
}
