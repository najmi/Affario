import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthPrincipal } from '../common/types/auth-principal';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { PrismaService } from '../database/prisma.service';
import { MediaService } from '../media/media.service';
import { EngagementService } from '../engagement/engagement.service';
import {
  PilotOfferMutationDto,
  PilotOfferSubmissionDto,
  PilotStoreMutationDto,
  PilotStoreSubmissionDto,
  PilotSubmissionStatusDto,
} from './dto/pilot-ops.dto';

@Injectable()
export class PilotOpsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
    private readonly auditLogs: AuditLogsService,
    private readonly engagement: EngagementService,
  ) {}

  async dashboard() {
    const [stores, activeOffers, pendingStoreRequests, pendingOfferRequests] = await Promise.all([
      this.prisma.store.count(),
      this.prisma.deal.count({ where: { status: 'active' } }),
      this.prisma.storeRequest.count({ where: { status: 'pending_review' } }),
      this.prisma.pilotOfferSubmission.count({ where: { status: 'pending_review' } }),
    ]);

    return {
      stores,
      activeOffers,
      pendingSubmissions: pendingStoreRequests + pendingOfferRequests,
    };
  }

  async analytics() {
    return this.engagement.adminAnalytics();
  }

  async references() {
    const [categories, cities, areas] = await Promise.all([
      this.prisma.category.findMany({
        where: { status: 'active' },
        orderBy: [{ sortOrder: 'asc' }, { nameAr: 'asc' }],
      }),
      this.prisma.city.findMany({
        where: { status: 'active' },
        orderBy: [{ sortOrder: 'asc' }, { nameAr: 'asc' }],
      }),
      this.prisma.area.findMany({
        where: { status: 'active' },
        orderBy: [{ sortOrder: 'asc' }, { nameAr: 'asc' }],
      }),
    ]);

    return {
      categories: categories.map((category) => ({
        id: category.id,
        nameAr: category.nameAr,
        slug: category.slug,
        sortOrder: category.sortOrder,
      })),
      cities: cities.map((city) => ({ id: city.id, nameAr: city.nameAr })),
      areas: areas.map((area) => ({ id: area.id, cityId: area.cityId, nameAr: area.nameAr })),
    };
  }

  async updateCategoryOrder(id: string, sortOrder: number) {
    return this.prisma.category.update({
      where: { id },
      data: { sortOrder },
      select: { id: true, nameAr: true, slug: true, sortOrder: true },
    });
  }

  async moveCategory(id: string, direction: 'up' | 'down') {
    return this.prisma.$transaction(async (tx) => {
      const categories = await tx.category.findMany({ where: { status: 'active' }, orderBy: [{ sortOrder: 'asc' }, { nameAr: 'asc' }], select: { id: true, nameAr: true, sortOrder: true } });
      const index = categories.findIndex((category) => category.id === id);
      const adjacentIndex = direction === 'up' ? index - 1 : index + 1;
      if (index < 0 || adjacentIndex < 0 || adjacentIndex >= categories.length) return categories;
      const reordered = [...categories];
      [reordered[index], reordered[adjacentIndex]] = [reordered[adjacentIndex], reordered[index]];
      if (categories[index].sortOrder === categories[adjacentIndex].sortOrder) {
        await Promise.all(reordered.map((category, order) => tx.category.update({ where: { id: category.id }, data: { sortOrder: order + 1 } })));
      } else {
        await Promise.all([
          tx.category.update({ where: { id: categories[index].id }, data: { sortOrder: categories[adjacentIndex].sortOrder } }),
          tx.category.update({ where: { id: categories[adjacentIndex].id }, data: { sortOrder: categories[index].sortOrder } }),
        ]);
      }
      return tx.category.findMany({ where: { status: 'active' }, orderBy: [{ sortOrder: 'asc' }, { nameAr: 'asc' }], select: { id: true, nameAr: true, sortOrder: true } });
    });
  }

  /**
   * The admin list shows a handful of fields per store. Sending every column
   * plus full category, city and area records made this 2.7 MB for 2,000
   * stores; only the fields the panel reads are returned.
   */
  async listStores() {
    const stores = await this.prisma.store.findMany({
      orderBy: [{ updatedAt: 'desc' }],
      select: {
        id: true, nameAr: true, categoryId: true, cityId: true, areaId: true, address: true,
        description: true, phone: true, whatsapp: true, status: true, updatedAt: true,
      },
    });
    // Look up categories, cities and areas once for the whole list: one
    // lookup per store meant 6,000 queries for 2,000 stores.
    const nameOnly = { id: true, nameAr: true } as const;
    const [categories, cities, areas] = await Promise.all([
      this.prisma.category.findMany({ where: { id: { in: this.unique(stores.map((s) => s.categoryId)) } }, select: nameOnly }),
      this.prisma.city.findMany({ where: { id: { in: this.unique(stores.map((s) => s.cityId)) } }, select: nameOnly }),
      this.prisma.area.findMany({ where: { id: { in: this.unique(stores.map((s) => s.areaId)) } }, select: nameOnly }),
    ]);
    const nameById = (rows: Array<{ id: string; nameAr: string }>) =>
      new Map(rows.map((row) => [row.id, { nameAr: row.nameAr }]));
    const [categoryById, cityById, areaById] = [nameById(categories), nameById(cities), nameById(areas)];
    return stores.map((store) => ({
      ...store,
      category: categoryById.get(store.categoryId) ?? null,
      city: cityById.get(store.cityId) ?? null,
      area: areaById.get(store.areaId) ?? null,
    }));
  }

  async storeDetail(id: string) {
    const store = await this.prisma.store.findUnique({ where: { id } });
    if (!store) throw new NotFoundException();
    return this.storeResponse(store);
  }

  async createStore(body: PilotStoreMutationDto) {
    await this.assertCategoryCityArea(body.categoryId, body.cityId, body.areaId);
    const store = await this.prisma.store.create({
      data: {
        nameAr: this.clean(body.nameAr),
        normalizedName: this.normalize(body.nameAr),
        categoryId: body.categoryId,
        cityId: body.cityId,
        areaId: body.areaId,
        address: this.optional(body.address),
        description: this.optional(body.description),
        phone: this.optional(body.phone),
        whatsapp: this.optional(body.whatsapp),
        status: body.status ?? 'active',
      },
    });
    return this.storeResponse(store);
  }

  async updateStore(id: string, body: PilotStoreMutationDto) {
    await this.assertCategoryCityArea(body.categoryId, body.cityId, body.areaId);
    const store = await this.prisma.store.update({
      where: { id },
      data: {
        nameAr: this.clean(body.nameAr),
        normalizedName: this.normalize(body.nameAr),
        categoryId: body.categoryId,
        cityId: body.cityId,
        areaId: body.areaId,
        address: this.optional(body.address),
        description: this.optional(body.description),
        phone: this.optional(body.phone),
        whatsapp: this.optional(body.whatsapp),
        status: body.status ?? 'active',
      },
    });
    return this.storeResponse(store);
  }

  /**
   * Every offer repeated its whole store record: 24.6 MB for 12,000 offers,
   * which a phone on a Libyan mobile network could not load. Only the fields
   * the admin panel shows are returned, with the store and category names.
   */
  async listOffers() {
    const deals = await this.prisma.deal.findMany({
      orderBy: [{ updatedAt: 'desc' }],
      select: {
        id: true, storeId: true, categoryId: true, title: true, description: true, discountValue: true,
        displayDiscountLabel: true, startDate: true, endDate: true, terms: true, status: true, updatedAt: true,
      },
    });
    const nameOnly = { id: true, nameAr: true } as const;
    const [stores, categories] = await Promise.all([
      this.prisma.store.findMany({ where: { id: { in: this.unique(deals.map((d) => d.storeId)) } }, select: nameOnly }),
      this.prisma.category.findMany({ where: { id: { in: this.unique(deals.map((d) => d.categoryId)) } }, select: nameOnly }),
    ]);
    const storeById = new Map(stores.map((store) => [store.id, { nameAr: store.nameAr }]));
    const categoryById = new Map(categories.map((category) => [category.id, { nameAr: category.nameAr }]));
    return deals.map((deal) => ({
      ...deal,
      store: storeById.get(deal.storeId) ?? null,
      category: categoryById.get(deal.categoryId) ?? null,
    }));
  }

  async offerDetail(id: string) {
    const deal = await this.prisma.deal.findUnique({ where: { id } });
    if (!deal) throw new NotFoundException();
    return this.offerResponse(deal);
  }

  async createOffer(user: AuthPrincipal, body: PilotOfferMutationDto) {
    const store = await this.prisma.store.findFirst({
      where: { id: body.storeId, status: { in: ['active', 'inactive'] } },
    });
    if (!store) throw new BadRequestException();
    this.assertDateWindow(body.startDate, body.endDate);
    const deal = await this.prisma.deal.create({
      data: {
        storeId: store.id,
        scope: 'store',
        title: this.clean(body.title),
        description: this.optional(body.description),
        categoryId: store.categoryId,
        areaId: store.areaId,
        discountType: 'percentage',
        discountValue: body.discountPercent,
        displayDiscountLabel: `${body.discountPercent}%`,
        startDate: this.date(body.startDate),
        endDate: this.date(body.endDate),
        terms: this.optional(body.conditions),
        availabilityNote: 'يرجى التأكد من توفر العرض قبل الزيارة.',
        status: body.status ?? 'active',
      },
    });
    if (body.imageId) {
      await this.linkOfferImage(user, deal.id, body.imageId);
    }
    return this.offerResponse(deal);
  }

  async updateOffer(user: AuthPrincipal, id: string, body: PilotOfferMutationDto) {
    const store = await this.prisma.store.findUnique({ where: { id: body.storeId } });
    if (!store) throw new BadRequestException();
    this.assertDateWindow(body.startDate, body.endDate);
    const deal = await this.prisma.deal.update({
      where: { id },
      data: {
        storeId: store.id,
        branchId: null,
        scope: 'store',
        title: this.clean(body.title),
        description: this.optional(body.description),
        categoryId: store.categoryId,
        areaId: store.areaId,
        discountType: 'percentage',
        discountValue: body.discountPercent,
        displayDiscountLabel: `${body.discountPercent}%`,
        startDate: this.date(body.startDate),
        endDate: this.date(body.endDate),
        terms: this.optional(body.conditions),
        status: body.status ?? 'active',
      },
    });
    if (body.imageId) {
      await this.linkOfferImage(user, deal.id, body.imageId);
    }
    return this.offerResponse(deal);
  }

  async listSubmissions() {
    const [stores, offers] = await Promise.all([
      this.prisma.storeRequest.findMany({ orderBy: { createdAt: 'desc' } }),
      this.prisma.pilotOfferSubmission.findMany({ orderBy: { createdAt: 'desc' } }),
    ]);
    const storeRequestIds = stores.map((store) => store.id);
    const [storeSubmissions, storeNotes] = await Promise.all([
      this.prisma.storeRequestSubmission.findMany({
      where: { storeRequestId: { in: stores.map((store) => store.id) } },
      orderBy: { createdAt: 'desc' },
      }),
      this.prisma.storeRequestNote.findMany({
        where: { storeRequestId: { in: storeRequestIds }, noteType: 'internal' },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const latestSubmissionByRequest = new Map<string, (typeof storeSubmissions)[number]>();
    for (const submission of storeSubmissions) {
      if (!latestSubmissionByRequest.has(submission.storeRequestId)) {
        latestSubmissionByRequest.set(submission.storeRequestId, submission);
      }
    }
    const latestInternalNoteByRequest = new Map<string, (typeof storeNotes)[number]>();
    for (const note of storeNotes) {
      if (!latestInternalNoteByRequest.has(note.storeRequestId)) {
        latestInternalNoteByRequest.set(note.storeRequestId, note);
      }
    }
    return [
      ...stores.map((item) => ({
        type: 'store',
        id: item.id,
        storeName: item.suggestedStoreName,
        status: item.status,
        requestCount: item.requestCount,
        priority: item.priority,
        categoryId: item.categoryId,
        cityId: item.cityId,
        areaId: item.areaId,
        address: item.address,
        phone: item.phone,
        whatsapp: item.whatsapp,
        contactPersonName: item.contactPersonName,
        branchCount: item.branchCount,
        instagramUrl: item.instagramUrl,
        facebookUrl: item.facebookUrl,
        googleMapsUrl: item.googleMapsUrl,
        publicNote: item.publicNote,
        internalNotes: latestInternalNoteByRequest.get(item.id)?.note ?? null,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        latestSubmission: latestSubmissionByRequest.get(item.id)
          ? {
              source: latestSubmissionByRequest.get(item.id)!.source,
              createdAt: latestSubmissionByRequest.get(item.id)!.createdAt,
              submitterName: latestSubmissionByRequest.get(item.id)!.submitterName,
              submitterPhone: latestSubmissionByRequest.get(item.id)!.submitterPhone,
              notes: latestSubmissionByRequest.get(item.id)!.notes,
            }
          : null,
      })),
      ...offers.map((item) => ({
        type: 'offer',
        id: item.id,
        title: item.offerTitle,
        contact: item.contactPhone ?? item.whatsapp,
        status: item.status,
        createdAt: item.createdAt,
        internalNotes: item.internalNotes,
      })),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async updateSubmission(type: string, id: string, body: PilotSubmissionStatusDto, adminUserId: string) {
    if (type === 'store') {
      if (!['new', 'contacted', 'interested', 'onboarded', 'not_interested'].includes(body.status)) {
        throw new BadRequestException();
      }
      const updated = await this.prisma.storeRequest.update({
        where: { id },
        data: { status: body.status, publicNote: this.optional(body.publicNote) },
      });
      if (body.internalNotes) {
        await this.prisma.storeRequestNote.create({
          data: {
            storeRequestId: id,
            adminUserId,
            note: body.internalNotes,
            noteType: 'internal',
          },
        });
      }
      await this.auditLogs.recordAdminAction({
        action: 'merchant_lead_status_updated',
        principal: { id: adminUserId, type: 'admin', role: 'admin', permissions: [] },
        entityType: 'store_request',
        entityId: updated.id,
        newValue: { status: updated.status },
      });
      return { type: 'store', id: updated.id, status: updated.status };
    }
    if (type === 'offer') {
      const updated = await this.prisma.pilotOfferSubmission.update({
        where: { id },
        data: {
          status: body.status,
          internalNotes: this.optional(body.internalNotes),
          publicNote: this.optional(body.publicNote),
        },
      });
      return { type: 'offer', id: updated.id, status: updated.status };
    }
    throw new BadRequestException();
  }

  async createStoreSubmission(body: PilotStoreSubmissionDto, merchantUserId?: string) {
    await this.assertCategoryCityArea(body.categoryId, body.cityId, body.areaId);
    const request = await this.prisma.storeRequest.create({
      data: {
        suggestedStoreName: this.clean(body.storeName),
        normalizedStoreName: this.normalize(body.storeName),
        categoryId: body.categoryId,
        cityId: body.cityId,
        areaId: body.areaId,
        address: this.clean(body.address),
        phone: this.clean(body.contactPhone),
        whatsapp: this.optional(body.whatsapp),
        status: 'pending_review',
        merchantUserId,
      },
    });
    await this.prisma.storeRequestSubmission.create({
      data: {
        storeRequestId: request.id,
        source: 'merchant_intake',
        notes: this.optional([body.contactName, body.notes].filter(Boolean).join(' - ')),
      },
    });
    return {
      id: request.id,
      status: request.status,
      message: 'تم استلام الطلب وسيتم مراجعته من فريق Affario',
    };
  }

  async createOfferSubmission(body: PilotOfferSubmissionDto, user?: AuthPrincipal) {
    if (!body.linkedStoreId && !body.storeName) throw new BadRequestException();
    if (body.linkedStoreId) {
      const store = await this.prisma.store.findUnique({ where: { id: body.linkedStoreId } });
      if (!store) throw new BadRequestException();
    }
    const media = body.imageId && user
      ? await this.media.assertLinkableMedia(user, body.imageId, 'offer_image')
      : null;
    const submission = await this.prisma.pilotOfferSubmission.create({
      data: {
        linkedStoreId: body.linkedStoreId,
        storeName: this.optional(body.storeName),
        contactName: this.optional(body.contactName),
        contactPhone: this.clean(body.contactPhone),
        whatsapp: this.optional(body.whatsapp),
        offerTitle: this.clean(body.offerTitle),
        discountPercent: body.discountPercent,
        description: this.optional(body.description),
        startDate: this.date(body.startDate),
        endDate: this.date(body.endDate),
        areaId: body.areaId,
        conditions: this.optional(body.conditions),
        imageUrl: media?.imageUrl ?? null,
        mediaAssetId: media?.id ?? null,
        status: 'pending_review',
        merchantUserId: user?.type === 'merchant' ? user.id : null,
      },
    });
    return {
      id: submission.id,
      status: submission.status,
      message: 'تم استلام الطلب وسيتم مراجعته من فريق Affario',
    };
  }

  async merchantSubmissions(user: AuthPrincipal) {
    if (user.type !== 'merchant') throw new BadRequestException();
    const [stores, offers] = await Promise.all([
      this.prisma.storeRequest.findMany({
        where: { merchantUserId: user.id },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.pilotOfferSubmission.findMany({
        where: { merchantUserId: user.id },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return [
      ...stores.map((item) => ({
        type: 'store',
        id: item.id,
        title: item.suggestedStoreName,
        status: item.status,
        publicNote: item.publicNote,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      })),
      ...offers.map((item) => ({
        type: 'offer',
        id: item.id,
        title: item.offerTitle,
        status: item.status,
        publicNote: item.publicNote,
        imageUrl: item.imageUrl,
        startDate: item.startDate,
        endDate: item.endDate,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      })),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  private async linkOfferImage(user: AuthPrincipal, dealId: string, imageId: string) {
    const media = await this.media.assertLinkableMedia(user, imageId, 'offer_image');
    await this.prisma.dealImage.create({
      data: {
        dealId,
        mediaAssetId: media.id,
        uploadedByAdminUserId: user.type === 'admin' ? user.id : null,
        uploadedByMerchantUserId: user.type === 'merchant' ? user.id : null,
        originalFilename: media.originalFilename,
        sanitizedFilename: media.sanitizedFilename,
        mimeType: media.mimeType,
        fileSizeBytes: media.fileSizeBytes,
        storageProvider: media.storageProvider,
        storageKey: media.storageKey,
        imageUrl: media.imageUrl,
        status: 'uploaded',
      },
    });
  }

  private async storeResponse(store: Awaited<ReturnType<PrismaService['store']['findUniqueOrThrow']>>) {
    const [category, city, area] = await Promise.all([
      this.prisma.category.findUnique({ where: { id: store.categoryId } }),
      this.prisma.city.findUnique({ where: { id: store.cityId } }),
      this.prisma.area.findUnique({ where: { id: store.areaId } }),
    ]);
    return { ...store, category, city, area };
  }

  private async offerResponse(deal: Awaited<ReturnType<PrismaService['deal']['findUniqueOrThrow']>>) {
    const [store, category] = await Promise.all([
      this.prisma.store.findUnique({ where: { id: deal.storeId } }),
      this.prisma.category.findUnique({ where: { id: deal.categoryId } }),
    ]);
    return { ...deal, store, category };
  }

  private async assertCategoryCityArea(categoryId: string, cityId: string, areaId: string) {
    const [category, city, area] = await Promise.all([
      this.prisma.category.findFirst({ where: { id: categoryId, status: 'active' } }),
      this.prisma.city.findFirst({ where: { id: cityId, status: 'active' } }),
      this.prisma.area.findFirst({ where: { id: areaId, cityId, status: 'active' } }),
    ]);
    if (!category || !city || !area) throw new BadRequestException();
  }

  private assertDateWindow(startDate: string, endDate: string) {
    if (this.date(endDate) < this.date(startDate)) throw new BadRequestException();
  }

  private unique(ids: string[]): string[] {
    return [...new Set(ids)];
  }

  private clean(value: string) {
    return value.trim().replace(/\s+/g, ' ');
  }

  private optional(value?: string | null) {
    const cleaned = value?.trim().replace(/\s+/g, ' ') ?? '';
    return cleaned || null;
  }

  private normalize(value: string) {
    return this.clean(value).toLowerCase();
  }

  private date(value: string) {
    return new Date(value);
  }
}
