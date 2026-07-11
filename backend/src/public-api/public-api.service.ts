import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CategoriesService } from '../categories/categories.service';
import { PrismaService } from '../database/prisma.service';
import { OfferPublishingService } from '../offers/offer-publishing.service';
import { MediaService } from '../media/media.service';
import {
  PublicLocationQueryDto,
  PublicOffersQueryDto,
  PublicStoresQueryDto,
} from './dto/public-query.dto';

@Injectable()
export class PublicApiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly publishing: OfferPublishingService,
    private readonly categories: CategoriesService,
    private readonly media: MediaService,
  ) {}

  async home(query: PublicLocationQueryDto) {
    await this.assertLocation(query);
    await this.publishing.markExpiredOffers();
    const baseWhere = await this.publishing.publishableWhere();
    const locationWhere = await this.offerLocationWhere(query);
    const where = this.andWhere(baseWhere, locationWhere);
    const [featured, latest, categories, deals] = await Promise.all([
      this.prisma.deal.findMany({
        where: this.andWhere(where, { isFeatured: true }),
        orderBy: [{ shareCount: 'desc' }, { createdAt: 'desc' }],
        take: 10,
      }),
      this.prisma.deal.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      this.categories.listCategories(),
      this.prisma.deal.findMany({
        where,
        select: { storeId: true },
        distinct: ['storeId'],
      }),
    ]);
    const stores = await this.prisma.store.findMany({
      where: { id: { in: deals.map((deal) => deal.storeId) }, status: 'active' },
      orderBy: [{ isFeatured: 'desc' }, { nameAr: 'asc' }],
      take: 12,
    });

    return {
      hero: null,
      cityContext: query.cityId
        ? await this.prisma.city.findFirst({
            where: { id: query.cityId, status: 'active' },
            select: { id: true, nameAr: true },
          })
        : null,
      featuredOffers: await this.mapOffers(featured),
      latestOffers: await this.mapOffers(latest),
      categories,
      stores: await Promise.all(stores.map((store) => this.storeSummary(store))),
    };
  }

  async listOffers(query: PublicOffersQueryDto) {
    await this.assertLocation(query);
    if (query.subcategoryId) {
      throw new BadRequestException();
    }
    await this.publishing.markExpiredOffers();
    const baseWhere = await this.publishing.publishableWhere();
    const filterWhere = await this.offerFilters(query);
    const where = this.andWhere(baseWhere, filterWhere);
    const orderBy = this.offerOrder(query.sort);
    const [total, deals] = await Promise.all([
      this.prisma.deal.count({ where }),
      this.prisma.deal.findMany({
        where,
        orderBy,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return {
      items: await this.mapOffers(deals),
      pagination: this.pagination(query.page, query.limit, total),
    };
  }

  async offerDetail(id: string) {
    await this.publishing.markExpiredOffers();
    const where = this.andWhere(await this.publishing.publishableWhere(), { id });
    const deal = await this.prisma.deal.findFirst({ where });
    if (!deal) {
      throw new NotFoundException();
    }
    return this.offerResponse(deal, true);
  }

  async listStores(query: PublicStoresQueryDto) {
    await this.assertLocation(query);
    await this.publishing.markExpiredOffers();
    const searchTerms = this.searchTerms(query.q);
    const categoryIds = searchTerms.length
      ? await this.matchingCategoryIds(searchTerms)
      : [];
    const locationIds = searchTerms.length
      ? await this.matchingLocationIds(searchTerms)
      : { cityIds: [], areaIds: [] };
    const where: Prisma.StoreWhereInput = {
      status: 'active',
      categoryId: query.categoryId,
      cityId: query.cityId,
      areaId: query.areaId,
      OR: searchTerms.length
        ? [
            ...this.stringSearch(searchTerms, ['nameAr', 'normalizedName', 'description', 'address']),
            { categoryId: { in: categoryIds } },
            { cityId: { in: locationIds.cityIds } },
            { areaId: { in: locationIds.areaIds } },
          ]
        : undefined,
    };
    const [total, stores] = await Promise.all([
      this.prisma.store.count({ where }),
      this.prisma.store.findMany({
        where,
        orderBy: [{ isFeatured: 'desc' }, { nameAr: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return {
      items: await Promise.all(stores.map((store) => this.storeSummary(store))),
      pagination: this.pagination(query.page, query.limit, total),
    };
  }

  async storeDetail(id: string) {
    await this.publishing.markExpiredOffers();
    const store = await this.prisma.store.findFirst({ where: { id, status: 'active' } });
    if (!store) {
      throw new NotFoundException();
    }
    const [branches, deals] = await Promise.all([
      this.prisma.branch.findMany({
        where: { storeId: id, status: 'active' },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.deal.findMany({
        where: this.andWhere(await this.publishing.publishableWhere(), { storeId: id }),
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      ...(await this.storeSummary(store)),
      description: store.description,
      address: store.address,
      latitude: this.number(store.latitude),
      longitude: this.number(store.longitude),
      phone: store.phone,
      whatsapp: store.whatsapp,
      instagramUrl: store.instagramUrl,
      facebookUrl: store.facebookUrl,
      openingHours: store.openingHours,
      branches: branches.map((branch) => ({
        id: branch.id,
        name: branch.name,
        cityId: branch.cityId,
        areaId: branch.areaId,
        address: branch.address,
        latitude: this.number(branch.latitude),
        longitude: this.number(branch.longitude),
        phone: branch.phone,
        whatsapp: branch.whatsapp,
        openingHours: branch.openingHours,
      })),
      offers: await this.mapOffers(deals),
    };
  }

  private async offerFilters(query: PublicOffersQueryDto): Promise<Prisma.DealWhereInput> {
    const locationWhere = await this.offerLocationWhere(query);
    if (!query.q) {
      return this.andWhere(locationWhere, {
        categoryId: query.categoryId,
        storeId: query.storeId,
        branchId: query.branchId,
      });
    }
    const searchTerms = this.searchTerms(query.q);
    const discountValues = this.discountValues(searchTerms);
    const [
      stores,
      categories,
      subcategories,
      branches,
      locationIds,
    ] = await Promise.all([
      this.matchingStoreIds(searchTerms),
      this.matchingCategoryIds(searchTerms),
      this.matchingSubcategoryIds(searchTerms),
      this.matchingBranchIds(searchTerms),
      this.matchingLocationIds(searchTerms),
    ]);

    return this.andWhere(locationWhere, {
      categoryId: query.categoryId,
      storeId: query.storeId,
      branchId: query.branchId,
      OR: [
        ...this.stringSearch(searchTerms, [
          'title',
          'description',
          'displayDiscountLabel',
          'discountType',
          'terms',
          'availabilityNote',
        ]),
        ...discountValues.map((value) => ({ discountValue: { equals: value } })),
        { storeId: { in: stores } },
        { categoryId: { in: categories } },
        { subcategoryId: { in: subcategories } },
        { branchId: { in: branches } },
        { areaId: { in: locationIds.areaIds } },
      ],
    });
  }

  private async matchingStoreIds(searchTerms: string[]): Promise<string[]> {
    if (!searchTerms.length) {
      return [];
    }
    const categoryIds = await this.matchingCategoryIds(searchTerms);
    const locationIds = await this.matchingLocationIds(searchTerms);
    const stores = await this.prisma.store.findMany({
      where: {
        status: 'active',
        OR: [
          ...this.stringSearch(searchTerms, ['nameAr', 'normalizedName', 'description', 'address']),
          { categoryId: { in: categoryIds } },
          { cityId: { in: locationIds.cityIds } },
          { areaId: { in: locationIds.areaIds } },
        ],
      },
      select: { id: true },
    });
    return stores.map((store) => store.id);
  }

  private async matchingCategoryIds(searchTerms: string[]): Promise<string[]> {
    if (!searchTerms.length) {
      return [];
    }
    const categories = await this.prisma.category.findMany({
      where: {
        status: 'active',
        OR: this.stringSearch(searchTerms, ['nameAr', 'slug']),
      },
      select: { id: true },
    });
    return categories.map((category) => category.id);
  }

  private async matchingSubcategoryIds(searchTerms: string[]): Promise<string[]> {
    if (!searchTerms.length) {
      return [];
    }
    const subcategories = await this.prisma.subcategory.findMany({
      where: {
        status: 'active',
        OR: this.stringSearch(searchTerms, ['nameAr', 'slug']),
      },
      select: { id: true },
    });
    return subcategories.map((subcategory) => subcategory.id);
  }

  private async matchingBranchIds(searchTerms: string[]): Promise<string[]> {
    if (!searchTerms.length) {
      return [];
    }
    const locationIds = await this.matchingLocationIds(searchTerms);
    const branches = await this.prisma.branch.findMany({
      where: {
        status: 'active',
        OR: [
          ...this.stringSearch(searchTerms, ['name', 'address']),
          { cityId: { in: locationIds.cityIds } },
          { areaId: { in: locationIds.areaIds } },
        ],
      },
      select: { id: true },
    });
    return branches.map((branch) => branch.id);
  }

  private async matchingLocationIds(
    searchTerms: string[],
  ): Promise<{ cityIds: string[]; areaIds: string[] }> {
    if (!searchTerms.length) {
      return { cityIds: [], areaIds: [] };
    }
    const [cities, areas] = await Promise.all([
      this.prisma.city.findMany({
        where: {
          status: 'active',
          OR: this.stringSearch(searchTerms, ['nameAr']),
        },
        select: { id: true },
      }),
      this.prisma.area.findMany({
        where: {
          status: 'active',
          OR: this.stringSearch(searchTerms, ['nameAr']),
        },
        select: { id: true },
      }),
    ]);
    return {
      cityIds: cities.map((city) => city.id),
      areaIds: areas.map((area) => area.id),
    };
  }

  private stringSearch<T extends string>(
    searchTerms: string[],
    fields: T[],
  ): Array<Record<T, { contains: string; mode: 'insensitive' }>> {
    return searchTerms.flatMap((term) =>
      fields.map((field) => ({
        [field]: { contains: term, mode: 'insensitive' },
      })) as Array<Record<T, { contains: string; mode: 'insensitive' }>>,
    );
  }

  private searchTerms(query?: string): string[] {
    const normalized = this.normalizeSearch(query);
    if (!normalized) {
      return [];
    }
    const terms = new Set<string>([
      normalized,
      normalized.replace(/[%٪]/g, '').trim(),
    ]);
    for (const term of [...terms]) {
      for (const synonym of this.searchSynonyms(term)) {
        terms.add(synonym);
      }
    }
    return [...terms].filter((term) => term.length >= 2);
  }

  private normalizeSearch(value?: string): string {
    return (value ?? '')
      .trim()
      .replace(/[٠-٩]/g, (digit) => `${'٠١٢٣٤٥٦٧٨٩'.indexOf(digit)}`)
      .replace(/[۰-۹]/g, (digit) => `${'۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)}`)
      .replace(/٪/g, '%')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ');
  }

  private searchSynonyms(term: string): string[] {
    const groups = [
      ['قهوة', 'قهوه', 'كوفي', 'كافيه', 'مقهى', 'مقهي', 'مقاهي', 'مطاعم ومقاهي', 'مطاعم', 'كافيهات'],
      ['مطعم', 'مطاعم', 'اكل', 'أكل', 'ماكولات', 'مأكولات', 'وجبات'],
      ['تسوق', 'سوبر', 'سوبرماركت', 'مواد غذائية', 'بقالة', 'بقاله', 'تسوق'],
      ['جمال', 'عنايه', 'عناية', 'صالون', 'تجميل', 'سبا'],
      ['طرابلس', 'tripoli'],
    ];
    const normalizedTerm = this.normalizeSearch(term);
    const matched = groups.find((group) =>
      group.some((item) => this.normalizeSearch(item) === normalizedTerm),
    );
    return matched ?? [];
  }

  private discountValues(searchTerms: string[]): number[] {
    const values = new Set<number>();
    for (const term of searchTerms) {
      const match = term.match(/\d+(\.\d+)?/);
      if (!match) {
        continue;
      }
      const value = Number(match[0]);
      if (Number.isFinite(value)) {
        values.add(value);
      }
    }
    return [...values];
  }

  private async offerLocationWhere(
    query: PublicLocationQueryDto,
  ): Promise<Prisma.DealWhereInput> {
    if (!query.cityId && !query.areaId) {
      return {};
    }
    const [stores, branches] = await Promise.all([
      this.prisma.store.findMany({
        where: {
          cityId: query.cityId,
          areaId: query.areaId,
          status: 'active',
        },
        select: { id: true },
      }),
      this.prisma.branch.findMany({
        where: {
          cityId: query.cityId,
          areaId: query.areaId,
          status: 'active',
        },
        select: { id: true },
      }),
    ]);
    return {
      OR: [
        { storeId: { in: stores.map((store) => store.id) } },
        { branchId: { in: branches.map((branch) => branch.id) } },
      ],
    };
  }

  private async assertLocation(query: PublicLocationQueryDto): Promise<void> {
    if ((query.lat === undefined) !== (query.lng === undefined)) {
      throw new BadRequestException();
    }
    if (query.cityId) {
      const city = await this.prisma.city.findFirst({
        where: { id: query.cityId, status: 'active' },
        select: { id: true },
      });
      if (!city) {
        throw new BadRequestException();
      }
    }
    if (query.areaId) {
      const area = await this.prisma.area.findFirst({
        where: {
          id: query.areaId,
          cityId: query.cityId,
          status: 'active',
        },
        select: { id: true },
      });
      if (!area) {
        throw new BadRequestException();
      }
    }
  }

  private async mapOffers(
    deals: Awaited<ReturnType<PrismaService['deal']['findMany']>>,
  ) {
    return Promise.all(deals.map((deal) => this.offerResponse(deal)));
  }

  private async offerResponse(
    deal: Awaited<ReturnType<PrismaService['deal']['findFirstOrThrow']>>,
    detail = false,
  ) {
    const [store, branch, category, image] = await Promise.all([
      this.prisma.store.findUniqueOrThrow({ where: { id: deal.storeId } }),
      deal.branchId ? this.prisma.branch.findUnique({ where: { id: deal.branchId } }) : null,
      this.prisma.category.findUniqueOrThrow({ where: { id: deal.categoryId } }),
      this.prisma.dealImage.findFirst({
        where: { dealId: deal.id, status: 'uploaded' },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const logoImageUrl = await this.media.imageUrl(store.logoImageId);
    return {
      id: deal.id,
      title: deal.title,
      description: deal.description,
      scope: deal.scope,
      store: {
        id: store.id,
        nameAr: store.nameAr,
        logoImageId: store.logoImageId,
        logoImageUrl,
      },
      branch: branch
        ? {
            id: branch.id,
            name: branch.name,
            cityId: branch.cityId,
            areaId: branch.areaId,
            address: branch.address,
            latitude: this.number(branch.latitude),
            longitude: this.number(branch.longitude),
          }
        : null,
      category: {
        id: category.id,
        nameAr: category.nameAr,
        slug: category.slug,
        icon: category.icon,
      },
      subcategory: null,
      imageId: image?.mediaAssetId ?? null,
      imageUrl: image?.imageUrl ?? null,
      discountType: deal.discountType,
      discountValue: this.number(deal.discountValue),
      displayDiscountLabel: deal.displayDiscountLabel,
      priceBefore: this.number(deal.priceBefore),
      priceAfter: this.number(deal.priceAfter),
      startDate: deal.startDate.toISOString().slice(0, 10),
      endDate: deal.endDate.toISOString().slice(0, 10),
      terms: detail ? deal.terms : undefined,
      availabilityNote: detail ? deal.availabilityNote : undefined,
      isFeatured: deal.isFeatured,
      popularity: deal.viewsCount + deal.shareCount + deal.saveCount,
      shareUrl: detail ? `/offers/${deal.id}` : undefined,
      deepLink: detail ? `affario://offers/${deal.id}` : undefined,
    };
  }

  private async storeSummary(
    store: Awaited<ReturnType<PrismaService['store']['findFirstOrThrow']>>,
  ) {
    const category = await this.prisma.category.findUnique({
      where: { id: store.categoryId },
      select: { id: true, nameAr: true, slug: true, icon: true },
    });
    const activeOfferCount = await this.prisma.deal.count({
      where: this.andWhere(await this.publishing.publishableWhere(), { storeId: store.id }),
    });
    return {
      id: store.id,
      nameAr: store.nameAr,
      logoImageId: store.logoImageId,
      logoImageUrl: await this.media.imageUrl(store.logoImageId),
      coverImageId: store.coverImageId,
      coverImageUrl: await this.media.imageUrl(store.coverImageId),
      category,
      cityId: store.cityId,
      areaId: store.areaId,
      address: store.address,
      isFeatured: store.isFeatured,
      activeOfferCount,
    };
  }

  private offerOrder(sort: PublicOffersQueryDto['sort']): Prisma.DealOrderByWithRelationInput[] {
    if (sort === 'ending_soon') {
      return [{ endDate: 'asc' }, { createdAt: 'desc' }];
    }
    if (sort === 'popular') {
      return [{ viewsCount: 'desc' }, { shareCount: 'desc' }, { saveCount: 'desc' }];
    }
    return [{ createdAt: 'desc' }];
  }

  private andWhere(
    ...parts: Array<Prisma.DealWhereInput | undefined>
  ): Prisma.DealWhereInput {
    const predicates = parts.filter(
      (part): part is Prisma.DealWhereInput =>
        part !== undefined && Object.keys(part).length > 0,
    );
    return { AND: predicates };
  }

  private pagination(page: number, limit: number, total: number) {
    return { page, limit, total, totalPages: Math.ceil(total / limit) };
  }

  private number(value: Prisma.Decimal | null): number | null {
    return value === null ? null : Number(value);
  }
}
