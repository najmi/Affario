import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CategoriesService } from '../categories/categories.service';
import { PrismaService } from '../database/prisma.service';
import { OfferPublishingService } from '../offers/offer-publishing.service';
import { MediaService } from '../media/media.service';
import {
  GeographicCoordinates,
  haversineDistanceKm,
} from '../common/utils/haversine-distance';
import {
  PublicLocationQueryDto,
  PublicOffersQueryDto,
  PublicStoresQueryDto,
} from './dto/public-query.dto';

export interface NearestActiveBranchesInput extends GeographicCoordinates {
  storeIds: readonly string[];
}

export interface NearestActiveBranch {
  storeId: string;
  branchId: string;
  distanceKm: number;
}

@Injectable()
export class PublicApiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly publishing: OfferPublishingService,
    private readonly categories: CategoriesService,
    private readonly media: MediaService,
  ) {}

  async nearestActiveBranchesForStores(
    input: NearestActiveBranchesInput,
  ): Promise<NearestActiveBranch[]> {
    const storeIds = [...new Set(input.storeIds)];
    if (storeIds.length === 0) return [];

    const branches = await this.prisma.branch.findMany({
      where: {
        storeId: { in: storeIds },
        status: 'active',
        latitude: { not: null },
        longitude: { not: null },
      },
      select: {
        id: true,
        storeId: true,
        latitude: true,
        longitude: true,
      },
    });
    const nearestByStore = new Map<string, NearestActiveBranch>();
    const userCoordinates: GeographicCoordinates = {
      latitude: input.latitude,
      longitude: input.longitude,
    };

    for (const branch of branches) {
      const branchCoordinates = this.validCoordinates(
        branch.latitude,
        branch.longitude,
      );
      if (!branchCoordinates) continue;

      const distanceKm = haversineDistanceKm(userCoordinates, branchCoordinates);
      const nearest = nearestByStore.get(branch.storeId);
      if (!nearest || distanceKm < nearest.distanceKm) {
        nearestByStore.set(branch.storeId, {
          storeId: branch.storeId,
          branchId: branch.id,
          distanceKm,
        });
      }
    }

    return storeIds.flatMap((storeId) => {
      const nearest = nearestByStore.get(storeId);
      return nearest ? [nearest] : [];
    });
  }

  async locations() {
    await this.publishing.markExpiredOffers();
    const [cities, areas, locationCounts] = await Promise.all([
      this.prisma.city.findMany({
        where: { status: 'active' },
        orderBy: [{ sortOrder: 'asc' }, { nameAr: 'asc' }],
        select: { id: true, nameAr: true, sortOrder: true },
      }),
      this.prisma.area.findMany({
        where: { status: 'active' },
        orderBy: [{ sortOrder: 'asc' }, { nameAr: 'asc' }],
        select: { id: true, cityId: true, nameAr: true },
      }),
      this.activeOfferLocationCounts(),
    ]);
    const cityCounts = new Map(locationCounts.cities.map((item) => [item.id, item.count]));
    const areaCounts = new Map(locationCounts.areas.map((item) => [item.id, item.count]));
    return {
      cities: cities.map((city) => ({
        id: city.id,
        name: city.nameAr,
        activeOffersCount: cityCounts.get(city.id) ?? 0,
        areas: areas
            .filter((area) => area.cityId === city.id)
            .map((area) => ({
              id: area.id,
              name: area.nameAr,
              activeOffersCount: areaCounts.get(area.id) ?? 0,
            })),
      })),
    };
  }

  private async activeOfferLocationCounts() {
    const now = new Date();
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const publishableOffers = Prisma.sql`
      WITH publishable_offers AS (
        SELECT deal.id, store.city_id AS store_city_id, store.area_id AS store_area_id,
          branch.city_id AS branch_city_id, branch.area_id AS branch_area_id,
          branch.status AS branch_status
        FROM deals AS deal
        INNER JOIN stores AS store ON store.id = deal.store_id AND store.status = 'active'
        INNER JOIN categories AS category ON category.id = deal.category_id AND category.status = 'active'
        LEFT JOIN branches AS branch ON branch.id = deal.branch_id
        WHERE deal.status = 'active'
          AND deal.start_date <= ${today}
          AND deal.end_date >= ${today}
          AND (
            deal.branch_id IS NULL
            OR deal.scope <> 'branch'
            OR branch.status = 'active'
          )
      ),
      offer_locations AS (
        SELECT id, store_city_id AS city_id, store_area_id AS area_id
        FROM publishable_offers
        UNION
        SELECT id, branch_city_id AS city_id, branch_area_id AS area_id
        FROM publishable_offers
        WHERE branch_status = 'active'
      )`;
    const [cities, areas] = await Promise.all([
      this.prisma.$queryRaw<Array<{ id: string; count: bigint | number }>>(
        Prisma.sql`${publishableOffers}
          SELECT city_id AS id, COUNT(DISTINCT id) AS count
          FROM offer_locations
          WHERE city_id IS NOT NULL
          GROUP BY city_id`,
      ),
      this.prisma.$queryRaw<Array<{ id: string; count: bigint | number }>>(
        Prisma.sql`${publishableOffers}
          SELECT area_id AS id, COUNT(DISTINCT id) AS count
          FROM offer_locations
          WHERE area_id IS NOT NULL
          GROUP BY area_id`,
      ),
    ]);
    return {
      cities: cities.map((item) => ({ id: item.id, count: Number(item.count) })),
      areas: areas.map((item) => ({ id: item.id, count: Number(item.count) })),
    };
  }

  async home(query: PublicLocationQueryDto) {
    await this.assertLocation(query);
    await this.publishing.markExpiredOffers();
    const baseWhere = await this.publishing.publishableWhere();
    const locationWhere = await this.offerLocationWhere(query);
    const where = this.andWhere(baseWhere, locationWhere);
    const [featured, latest, categories, deals, categoryCounts] = await Promise.all([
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
      this.prisma.deal.groupBy({
        by: ['categoryId'],
        where,
        _count: { _all: true },
      }),
    ]);
    const storeIds = deals.map((deal) => deal.storeId);
    const rankedStoreIds = storeIds.length === 0
      ? []
      : (
          await this.prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`
            SELECT id
            FROM stores
            WHERE id IN (${Prisma.join(storeIds.map((id) => Prisma.sql`${id}::uuid`))})
              AND status = 'active'
            ORDER BY
              CASE
                WHEN cover_image_id IS NOT NULL AND logo_image_id IS NOT NULL THEN 0
                WHEN cover_image_id IS NOT NULL OR logo_image_id IS NOT NULL THEN 1
                ELSE 2
              END ASC,
              is_featured DESC,
              name_ar ASC
            LIMIT 12
          `)
        ).map((store) => store.id);
    const fetchedStores = rankedStoreIds.length === 0
      ? []
      : await this.prisma.store.findMany({
          where: { id: { in: rankedStoreIds }, status: 'active' },
        });
    const storesById = new Map(fetchedStores.map((store) => [store.id, store]));
    const stores = rankedStoreIds.flatMap((storeId) => {
      const store = storesById.get(storeId);
      return store ? [store] : [];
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
      categories: categories.map((category) => ({
        ...category,
        activeOffersCount:
            categoryCounts.find((count) => count.categoryId === category.id)?._count._all ?? 0,
      })),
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
    const todayWhere = this.todayWhere(query);
    const where = this.andWhere(
      baseWhere,
      filterWhere,
      this.minimumDiscountWhere(query.minDiscount),
      todayWhere,
    );
    const orderBy = this.offerOrder(query.sort, query.minDiscount);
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
      facets: await this.offerFacets(query, baseWhere, todayWhere),
    };
  }

  private async offerFacets(
    query: PublicOffersQueryDto,
    baseWhere: Prisma.DealWhereInput,
    todayWhere: Prisma.DealWhereInput,
  ) {
    const categoryQuery = Object.assign(new PublicOffersQueryDto(), query, {
      categoryId: undefined,
    });
    const categoryWhere = this.andWhere(
      baseWhere,
      await this.offerFilters(categoryQuery),
      this.minimumDiscountWhere(query.minDiscount),
      todayWhere,
    );
    const categoryCounts = await this.prisma.deal.groupBy({
      by: ['categoryId'],
      where: categoryWhere,
      _count: { _all: true },
    });
    const categoriesTotal = await this.prisma.deal.count({ where: categoryWhere });
    const categories = await this.prisma.category.findMany({
      where: { status: 'active' },
      orderBy: [{ sortOrder: 'asc' }, { nameAr: 'asc' }],
      select: { id: true, nameAr: true },
    });

    const areas = await this.prisma.area.findMany({
      where: { cityId: query.cityId, status: 'active' },
      orderBy: [{ sortOrder: 'asc' }, { nameAr: 'asc' }],
      select: { id: true, nameAr: true },
    });

    // The area facet is disjunctive: it keeps every active constraint except
    // the selected area itself.  Its structured location predicate must stay
    // identical to the one used by the paginated result query.
    const areaQuery = Object.assign(new PublicOffersQueryDto(), query, {
      areaId: undefined,
    });
    const offerAreaCounts = await this.offerAreaFacetCounts(areaQuery, areas.map((area) => area.id));
    const areaCounts = areas.map((area) => ({
      id: area.id,
      name: area.nameAr,
      count: offerAreaCounts.get(area.id) ?? 0,
    }));
    const areasTotal = await this.prisma.deal.count({
      where: this.andWhere(
        baseWhere,
        await this.offerFilters(areaQuery),
        this.minimumDiscountWhere(query.minDiscount),
        todayWhere,
      ),
    });

    return {
      categories: categories.map((category) => ({
        id: category.id,
        name: category.nameAr,
        count:
          categoryCounts.find((item) => item.categoryId === category.id)?._count
            ._all ?? 0,
      })),
      areas: areaCounts,
      categoriesTotal,
      areasTotal,
    };
  }

  private async storeFacets(query: PublicStoresQueryDto) {
    const searchTerms = this.searchTerms(query.q);
    const categoryIds = searchTerms.length
      ? await this.matchingCategoryIds(searchTerms)
      : [];
    const locationIds = searchTerms.length
      ? await this.matchingLocationIds(searchTerms)
      : { cityIds: [], areaIds: [] };
    const qualifyingStoreIds = await this.qualifyingStoreIds(
      query.hasOfferMinDiscount,
      query.hasActiveOffers,
    );

    const baseWhere: Prisma.StoreWhereInput = {
      status: 'active',
      cityId: query.cityId,
      areaId: query.areaId,
      id: qualifyingStoreIds == null ? undefined : { in: qualifyingStoreIds },
      isFeatured: query.featured ? true : undefined,
      OR: searchTerms.length
        ? [
            ...this.stringSearch(searchTerms, [
              'nameAr',
              'normalizedName',
              'description',
              'address',
            ]),
            { categoryId: { in: categoryIds } },
            { cityId: { in: locationIds.cityIds } },
            { areaId: { in: locationIds.areaIds } },
          ]
        : undefined,
    };

    const categoryCounts = await this.prisma.store.groupBy({
      by: ['categoryId'],
      where: baseWhere,
      _count: { _all: true },
    });
    const categoriesTotal = await this.prisma.store.count({ where: baseWhere });
    const categories = await this.prisma.category.findMany({
      where: { status: 'active' },
      orderBy: [{ sortOrder: 'asc' }, { nameAr: 'asc' }],
      select: { id: true, nameAr: true },
    });

    const areas = query.cityId
      ? await this.prisma.area.findMany({
          where: { cityId: query.cityId, status: 'active' },
          orderBy: [{ sortOrder: 'asc' }, { nameAr: 'asc' }],
          select: { id: true, nameAr: true },
        })
      : [];

    const storeAreaCounts = await this.storeAreaFacetCounts(
      query,
      areas.map((area) => area.id),
      searchTerms,
      categoryIds,
      locationIds,
      qualifyingStoreIds,
    );
    const areaCounts = areas.map((area) => ({
      id: area.id,
      name: area.nameAr,
      count: storeAreaCounts.get(area.id) ?? 0,
    }));
    const areasTotal = await this.prisma.store.count({
      where: {
        ...baseWhere,
        areaId: undefined,
        categoryId: query.categoryId,
      },
    });

    return {
      categories: categories.map((category) => ({
        id: category.id,
        name: category.nameAr,
        count:
          categoryCounts.find((item) => item.categoryId === category.id)?._count
            ._all ?? 0,
      })),
      areas: areaCounts,
      categoriesTotal,
      areasTotal,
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
    const qualifyingStoreIds = await this.qualifyingStoreIds(
      query.hasOfferMinDiscount,
      query.hasActiveOffers,
    );
    const where: Prisma.StoreWhereInput = {
      status: 'active',
      categoryId: query.categoryId,
      cityId: query.cityId,
      areaId: query.areaId,
      id: qualifyingStoreIds == null ? undefined : { in: qualifyingStoreIds },
      isFeatured: query.featured ? true : undefined,
      OR: searchTerms.length
        ? [
            ...this.stringSearch(searchTerms, ['nameAr', 'normalizedName', 'description', 'address']),
            { categoryId: { in: categoryIds } },
            { cityId: { in: locationIds.cityIds } },
            { areaId: { in: locationIds.areaIds } },
          ]
        : undefined,
    };
    const nearbyPage =
      query.lat != null && query.lng != null
        ? await this.nearbyStorePage({
            query,
            searchTerms,
            categoryIds,
            locationIds,
            qualifyingStoreIds,
          })
        : null;
    const [total, stores] = await Promise.all([
      this.prisma.store.count({ where }),
      nearbyPage
        ? this.prisma.store.findMany({
            where: { ...where, id: { in: nearbyPage.map((item) => item.id) } },
          })
        : this.prisma.store.findMany({
            where,
            orderBy: [{ isFeatured: 'desc' }, { nameAr: 'asc' }],
            skip: (query.page - 1) * query.limit,
            take: query.limit,
          }),
    ]);

    const orderedStores = nearbyPage
      ? nearbyPage.flatMap((item) => {
          const store = stores.find((candidate) => candidate.id === item.id);
          return store ? [store] : [];
        })
      : stores;

    const items = await Promise.all(orderedStores.map((store) => this.storeSummary(store)));
    let nearestByStore: Map<string, NearestActiveBranch> | null = null;
    if (nearbyPage) {
      nearestByStore = new Map(
        nearbyPage.flatMap((item) =>
          item.nearestBranchId == null || item.distanceKm == null
            ? []
            : [[item.id, { storeId: item.id, branchId: item.nearestBranchId, distanceKm: item.distanceKm }]],
        ),
      );
    } else if (query.lat != null && query.lng != null) {
      nearestByStore = new Map(
        (
          await this.nearestActiveBranchesForStores({
            latitude: query.lat,
            longitude: query.lng,
            storeIds: orderedStores.map((store) => store.id),
          })
        ).map((nearest) => [nearest.storeId, nearest]),
      );
    }

    return {
      items: nearestByStore
        ? items.map((store) => {
            const nearest = nearestByStore.get(store.id);
            return nearest
              ? {
                  ...store,
                  nearestBranchId: nearest.branchId,
                  distanceKm: nearest.distanceKm,
                }
              : store;
          })
        : items,
      pagination: this.pagination(query.page, query.limit, total),
      facets: await this.storeFacets(query),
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

  private async nearbyStorePage(input: {
    query: PublicStoresQueryDto;
    searchTerms: string[];
    categoryIds: string[];
    locationIds: { cityIds: string[]; areaIds: string[] };
    qualifyingStoreIds: string[] | null;
  }): Promise<Array<{ id: string; nearestBranchId: string | null; distanceKm: number | null }>> {
    const { query, searchTerms, categoryIds, locationIds, qualifyingStoreIds } = input;
    const conditions: Prisma.Sql[] = [Prisma.sql`s."status" = 'active'`];
    if (query.categoryId) conditions.push(Prisma.sql`s."category_id" = ${query.categoryId}::uuid`);
    if (query.cityId) conditions.push(Prisma.sql`s."city_id" = ${query.cityId}::uuid`);
    if (query.areaId) conditions.push(Prisma.sql`s."area_id" = ${query.areaId}::uuid`);
    if (query.featured) conditions.push(Prisma.sql`s."is_featured" = true`);
    if (qualifyingStoreIds != null) {
      conditions.push(
        qualifyingStoreIds.length
          ? Prisma.sql`s."id" IN (${Prisma.join(qualifyingStoreIds.map((id) => Prisma.sql`${id}::uuid`))})`
          : Prisma.sql`false`,
      );
    }
    if (searchTerms.length) {
      const matches = searchTerms.flatMap((term) => [
        Prisma.sql`s."name_ar" ILIKE ${`%${term}%`}`,
        Prisma.sql`s."normalized_name" ILIKE ${`%${term}%`}`,
        Prisma.sql`s."description" ILIKE ${`%${term}%`}`,
        Prisma.sql`s."address" ILIKE ${`%${term}%`}`,
      ]);
      if (categoryIds.length) matches.push(Prisma.sql`s."category_id" IN (${Prisma.join(categoryIds.map((id) => Prisma.sql`${id}::uuid`))})`);
      if (locationIds.cityIds.length) matches.push(Prisma.sql`s."city_id" IN (${Prisma.join(locationIds.cityIds.map((id) => Prisma.sql`${id}::uuid`))})`);
      if (locationIds.areaIds.length) matches.push(Prisma.sql`s."area_id" IN (${Prisma.join(locationIds.areaIds.map((id) => Prisma.sql`${id}::uuid`))})`);
      conditions.push(Prisma.sql`(${Prisma.join(matches, ' OR ')})`);
    }

    return this.prisma.$queryRaw(Prisma.sql`
      SELECT s."id", nearest."id" AS "nearestBranchId", nearest."distanceKm"
      FROM "stores" s
      LEFT JOIN LATERAL (
        SELECT b."id", 6371.0088 * acos(LEAST(1.0, GREATEST(-1.0,
          cos(radians(${query.lat!})) * cos(radians(b."latitude"::double precision)) *
          cos(radians(b."longitude"::double precision) - radians(${query.lng!})) +
          sin(radians(${query.lat!})) * sin(radians(b."latitude"::double precision))
        ))) AS "distanceKm"
        FROM "branches" b
        WHERE b."store_id" = s."id" AND b."status" = 'active'
          AND b."latitude" IS NOT NULL AND b."longitude" IS NOT NULL
        ORDER BY "distanceKm" ASC, b."id" ASC
        LIMIT 1
      ) nearest ON true
      WHERE ${Prisma.join(conditions, ' AND ')}
      ORDER BY (nearest."distanceKm" IS NULL) ASC, nearest."distanceKm" ASC NULLS LAST,
        s."is_featured" DESC, s."name_ar" ASC
      OFFSET ${(query.page - 1) * query.limit} LIMIT ${query.limit}
    `) as Promise<Array<{ id: string; nearestBranchId: string | null; distanceKm: number | null }>>;
  }

  private sqlIn(column: Prisma.Sql, values: Array<string | number>): Prisma.Sql {
    return values.length ? Prisma.sql`${column} IN (${Prisma.join(values)})` : Prisma.sql`FALSE`;
  }

  private sqlUuidIn(column: Prisma.Sql, values: string[]): Prisma.Sql {
    return values.length
      ? Prisma.sql`${column} IN (${Prisma.join(values.map((value) => Prisma.sql`${value}::uuid`))})`
      : Prisma.sql`FALSE`;
  }

  private sqlUuid(value: string): Prisma.Sql {
    return Prisma.sql`${value}::uuid`;
  }

  private sqlContains(column: Prisma.Sql, terms: string[]): Prisma.Sql[] {
    return terms.map((term) => Prisma.sql`${column} ILIKE ${`%${term}%`}`);
  }

  private async offerAreaFacetCounts(
    query: PublicOffersQueryDto,
    areaIds: string[],
  ): Promise<Map<string, number>> {
    if (!areaIds.length) return new Map();
    const searchTerms = this.searchTerms(query.q);
    const discountValues = this.discountValues(searchTerms);
    const [stores, categories, subcategories, branches, locationIds] = searchTerms.length
      ? await Promise.all([
          this.matchingStoreIds(searchTerms),
          this.matchingCategoryIds(searchTerms),
          this.matchingSubcategoryIds(searchTerms),
          this.matchingBranchIds(searchTerms),
          this.matchingLocationIds(searchTerms),
        ])
      : [[], [], [], [], { cityIds: [], areaIds: [] }];
    const now = new Date();
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const where: Prisma.Sql[] = [
      Prisma.sql`deal.status = 'active'`,
      Prisma.sql`store.status = 'active'`,
      Prisma.sql`category.status = 'active'`,
      // The columns are PostgreSQL DATE values. Keep the comparison date-only
      // so an offer ending today is not lost through timestamp time-zone
      // coercion in this raw aggregation query.
      Prisma.sql`deal.start_date <= ${today}::date`,
      Prisma.sql`deal.end_date >= ${today}::date`,
      Prisma.sql`(deal.branch_id IS NULL OR deal.scope <> 'branch' OR branch.status = 'active')`,
    ];
    if (query.categoryId) where.push(Prisma.sql`deal.category_id = ${this.sqlUuid(query.categoryId)}`);
    if (query.storeId) where.push(Prisma.sql`deal.store_id = ${this.sqlUuid(query.storeId)}`);
    if (query.branchId) where.push(Prisma.sql`deal.branch_id = ${this.sqlUuid(query.branchId)}`);
    if (query.minDiscount !== undefined) {
      where.push(Prisma.sql`deal.discount_type = 'percentage'`);
      where.push(Prisma.sql`deal.discount_value >= ${query.minDiscount}`);
    }
    if (query.createdToday || query.endingToday) {
      const start = new Date(query.dayStartUtc!);
      const end = new Date(query.dayEndUtc!);
      if (query.createdToday) where.push(Prisma.sql`deal.created_at >= ${start} AND deal.created_at < ${end}`);
      if (query.endingToday) where.push(Prisma.sql`deal.end_date >= ${start} AND deal.end_date < ${end}`);
    }
    if (searchTerms.length) {
      const matches = [
        ...['title', 'description', 'display_discount_label', 'discount_type', 'terms', 'availability_note'].flatMap(
          (field) => this.sqlContains(Prisma.raw(`deal.${field}`), searchTerms),
        ),
        this.sqlIn(Prisma.sql`deal.discount_value`, discountValues),
        this.sqlUuidIn(Prisma.sql`deal.store_id`, stores),
        this.sqlUuidIn(Prisma.sql`deal.category_id`, categories),
        this.sqlUuidIn(Prisma.sql`deal.subcategory_id`, subcategories),
        this.sqlUuidIn(Prisma.sql`deal.branch_id`, branches),
        this.sqlUuidIn(Prisma.sql`deal.area_id`, locationIds.areaIds),
      ];
      where.push(Prisma.sql`(${Prisma.join(matches, ' OR ')})`);
    }
    const rows = await this.prisma.$queryRaw<Array<{ id: string; count: bigint | number }>>(
      Prisma.sql`
        WITH qualifying_offers AS (
          SELECT deal.id, deal.store_id, deal.branch_id, branch.area_id AS branch_area_id,
            branch.city_id AS branch_city_id
          FROM deals AS deal
          INNER JOIN stores AS store ON store.id = deal.store_id
          INNER JOIN categories AS category ON category.id = deal.category_id
          LEFT JOIN branches AS branch ON branch.id = deal.branch_id
          WHERE ${Prisma.join(where, ' AND ')}
        ), canonical_offer_areas AS (
          -- An explicitly attached branch is the single canonical location
          -- for that offer. A store-level offer is available through each
          -- active branch of its store, deduplicated per offer/area pair.
          SELECT DISTINCT offer_id, area_id, city_id
          FROM (
            SELECT id AS offer_id, branch_area_id AS area_id, branch_city_id AS city_id
            FROM qualifying_offers
            WHERE branch_id IS NOT NULL
            UNION ALL
            SELECT offer.id AS offer_id, store_branch.area_id, store_branch.city_id
            FROM qualifying_offers AS offer
            INNER JOIN branches AS store_branch
              ON store_branch.store_id = offer.store_id
              AND store_branch.status = 'active'
            WHERE offer.branch_id IS NULL
          ) AS mapped_offer_areas
          WHERE area_id IS NOT NULL
        )
        SELECT area_id AS id, COUNT(DISTINCT offer_id) AS count
        FROM canonical_offer_areas
        WHERE ${this.sqlUuidIn(Prisma.sql`area_id`, areaIds)}
          ${query.cityId ? Prisma.sql`AND city_id = ${this.sqlUuid(query.cityId)}` : Prisma.empty}
        GROUP BY area_id`,
    );
    return new Map(rows.map((row) => [row.id, Number(row.count)]));
  }

  private async storeAreaFacetCounts(
    query: PublicStoresQueryDto,
    areaIds: string[],
    searchTerms: string[],
    categoryIds: string[],
    locationIds: { cityIds: string[]; areaIds: string[] },
    qualifyingStoreIds: string[] | null,
  ): Promise<Map<string, number>> {
    if (!areaIds.length) return new Map();
    const where: Prisma.Sql[] = [Prisma.sql`store.status = 'active'`];
    if (query.cityId) where.push(Prisma.sql`store.city_id = ${this.sqlUuid(query.cityId)}`);
    if (query.categoryId) where.push(Prisma.sql`store.category_id = ${this.sqlUuid(query.categoryId)}`);
    if (query.featured) where.push(Prisma.sql`store.is_featured = true`);
    if (qualifyingStoreIds !== null) where.push(this.sqlUuidIn(Prisma.sql`store.id`, qualifyingStoreIds));
    if (searchTerms.length) {
      const matches = [
        ...['name_ar', 'normalized_name', 'description', 'address'].flatMap((field) =>
          this.sqlContains(Prisma.raw(`store.${field}`), searchTerms),
        ),
        this.sqlUuidIn(Prisma.sql`store.category_id`, categoryIds),
        this.sqlUuidIn(Prisma.sql`store.city_id`, locationIds.cityIds),
        this.sqlUuidIn(Prisma.sql`store.area_id`, locationIds.areaIds),
      ];
      where.push(Prisma.sql`(${Prisma.join(matches, ' OR ')})`);
    }
    const rows = await this.prisma.$queryRaw<Array<{ id: string; count: bigint | number }>>(
      Prisma.sql`
        SELECT store.area_id AS id, COUNT(DISTINCT store.id) AS count
        FROM stores AS store
        WHERE ${Prisma.join(where, ' AND ')}
          AND ${this.sqlUuidIn(Prisma.sql`store.area_id`, areaIds)}
        GROUP BY store.area_id`,
    );
    return new Map(rows.map((row) => [row.id, Number(row.count)]));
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

  private minimumDiscountWhere(minDiscount?: number): Prisma.DealWhereInput {
    if (minDiscount === undefined) return {};
    return {
      discountType: 'percentage',
      discountValue: { gte: minDiscount },
    };
  }

  private todayWhere(query: PublicOffersQueryDto): Prisma.DealWhereInput {
    if (!query.createdToday && !query.endingToday) return {};
    if (!query.dayStartUtc || !query.dayEndUtc) {
      throw new BadRequestException();
    }
    const startOfDay = new Date(query.dayStartUtc);
    const startOfNextDay = new Date(query.dayEndUtc);
    const duration = startOfNextDay.getTime() - startOfDay.getTime();
    if (
      !Number.isFinite(startOfDay.getTime()) ||
      !Number.isFinite(startOfNextDay.getTime()) ||
      startOfDay >= startOfNextDay ||
      duration < 23 * 60 * 60 * 1000 ||
      duration > 25 * 60 * 60 * 1000
    ) {
      throw new BadRequestException();
    }
    return {
      createdAt: query.createdToday
          ? { gte: startOfDay, lt: startOfNextDay }
          : undefined,
      endDate: query.endingToday
          ? { gte: startOfDay, lt: startOfNextDay }
          : undefined,
    };
  }

  private async qualifyingStoreIds(
    minDiscount?: number,
    hasActiveOffers?: boolean,
  ): Promise<string[] | null> {
    if (minDiscount === undefined && !hasActiveOffers) return null;
    const deals = await this.prisma.deal.findMany({
      where: this.andWhere(
        await this.publishing.publishableWhere(),
        this.minimumDiscountWhere(minDiscount),
      ),
      select: { storeId: true },
      distinct: ['storeId'],
    });
    return deals.map((deal) => deal.storeId);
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
    const branches = await this.prisma.branch.findMany({
      where: {
        cityId: query.cityId,
        areaId: query.areaId,
        status: 'active',
      },
      select: { id: true, storeId: true },
    });
    return {
      OR: [
        // An attached branch is authoritative. Store-level offers are
        // available through active matching branches of their store.
        { branchId: null, storeId: { in: [...new Set(branches.map((branch) => branch.storeId))] } },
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
    const logo = await this.media.storeMediaUrls(store.logoImageId, 'store_logo');
    return {
      id: deal.id,
      title: deal.title,
      description: deal.description,
      scope: deal.scope,
      store: {
        id: store.id,
        nameAr: store.nameAr,
        logoImageId: store.logoImageId,
        logoImageUrl: logo.mainUrl,
        logoThumbnailUrl: logo.variantUrl,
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
    const [logo, cover] = await Promise.all([
      this.media.storeMediaUrls(store.logoImageId, 'store_logo'),
      this.media.storeMediaUrls(store.coverImageId, 'store_cover'),
    ]);
    return {
      id: store.id,
      nameAr: store.nameAr,
      logoImageId: store.logoImageId,
      logoImageUrl: logo.mainUrl,
      logoThumbnailUrl: logo.variantUrl,
      coverImageId: store.coverImageId,
      coverImageUrl: cover.mainUrl,
      coverCardImageUrl: cover.variantUrl,
      category,
      cityId: store.cityId,
      areaId: store.areaId,
      address: store.address,
      isFeatured: store.isFeatured,
      activeOfferCount,
    };
  }

  private offerOrder(
    sort: PublicOffersQueryDto['sort'],
    minDiscount?: number,
  ): Prisma.DealOrderByWithRelationInput[] {
    if (sort === 'ending_soon') {
      return [{ endDate: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }];
    }
    if (sort === 'popular') {
      return [{ viewsCount: 'desc' }, { shareCount: 'desc' }, { saveCount: 'desc' }, { id: 'asc' }];
    }
    if (sort === 'highest_discount') {
      // The persisted discount value is the only truthful cross-type numeric field;
      // fixed amounts and percentages are not normalized or claimed comparable.
      return [{ discountValue: 'desc' }, { endDate: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }];
    }
    if (minDiscount !== undefined) {
      return [{ discountValue: 'desc' }, { createdAt: 'desc' }, { endDate: 'asc' }, { id: 'asc' }];
    }
    return [{ createdAt: 'desc' }, { id: 'asc' }];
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

  private validCoordinates(
    latitude: Prisma.Decimal | null,
    longitude: Prisma.Decimal | null,
  ): GeographicCoordinates | null {
    const numericLatitude = this.number(latitude);
    const numericLongitude = this.number(longitude);
    if (numericLatitude === null || numericLongitude === null) return null;
    if (
      !Number.isFinite(numericLatitude) ||
      !Number.isFinite(numericLongitude) ||
      numericLatitude < -90 ||
      numericLatitude > 90 ||
      numericLongitude < -180 ||
      numericLongitude > 180
    ) {
      return null;
    }
    return { latitude: numericLatitude, longitude: numericLongitude };
  }
}
