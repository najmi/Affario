import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PrismaService } from '../database/prisma.service';
import { MediaService } from '../media/media.service';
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
      })),
      cities: cities.map((city) => ({ id: city.id, nameAr: city.nameAr })),
      areas: areas.map((area) => ({ id: area.id, cityId: area.cityId, nameAr: area.nameAr })),
    };
  }

  async listStores() {
    const stores = await this.prisma.store.findMany({
      orderBy: [{ updatedAt: 'desc' }],
    });
    return Promise.all(stores.map((store) => this.storeResponse(store)));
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

  async listOffers() {
    const deals = await this.prisma.deal.findMany({ orderBy: [{ updatedAt: 'desc' }] });
    return Promise.all(deals.map((deal) => this.offerResponse(deal)));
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
    return [
      ...stores.map((item) => ({
        type: 'store',
        id: item.id,
        title: item.suggestedStoreName,
        contact: item.phone ?? item.whatsapp,
        status: item.status,
        createdAt: item.createdAt,
        internalNotes: null,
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
