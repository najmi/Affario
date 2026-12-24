import { offerShareUrl, storeShareUrl } from "../share/share-links";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { CategoriesService } from "../categories/categories.service";
import { PrismaService } from "../database/prisma.service";
import { OfferPublishingService } from "../offers/offer-publishing.service";
import {
  backendOnlyExactAliases,
  backendOnlyMultiCategoryAliases,
  searchIntentDefinitions,
} from "./generated-search-intents";
import { MediaService } from "../media/media.service";
import {
  GeographicCoordinates,
  haversineDistanceKm,
} from "../common/utils/haversine-distance";
import {
  PublicLocationQueryDto,
  PublicNearbyCategoryFacetsQueryDto,
  PublicSearchCategoryAvailabilityQueryDto,
  PublicOffersQueryDto,
  PublicStoresQueryDto,
} from "./dto/public-query.dto";

export interface NearestActiveBranchesInput extends GeographicCoordinates {
  storeIds: readonly string[];
}

export interface NearestActiveBranch {
  storeId: string;
  branchId: string;
  distanceKm: number;
}

interface StoreBranchContext {
  branchId: string;
  branchName: string;
  branchAreaId: string | null;
  branchAreaName: string | null;
  branchAddress: string | null;
}

interface NearbyStorePageItem extends StoreBranchContext {
  id: string;
  distanceKm: number;
}

const FACET_CACHE_TTL_MS = 30_000;
const FACET_CACHE_MAX_ENTRIES = 500;

@Injectable()
export class PublicApiService {
  private readonly facetCountCache = new Map<
    string,
    {
      expiresAt: number;
      value: Promise<{ areas: Map<string, number>; categories: Map<string, number> }>;
    }
  >();

  constructor(
    private readonly prisma: PrismaService,
    private readonly publishing: OfferPublishingService,
    private readonly categories: CategoriesService,
    private readonly media: MediaService,
  ) {}

  // Coordinates are validated by the DTO but not yet used to limit by distance:
  // this lists categories that have geo-located active branches anywhere.
  async nearbyCategoryFacets(_query: PublicNearbyCategoryFacetsQueryDto) {
    await this.publishing.markExpiredOffersForPublicRead();
    const today = new Date();
    const date = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
    );
    const rows = await this.prisma.$queryRaw<
      Array<{ id: string; name: string }>
    >(Prisma.sql`
      WITH nearby_offer_categories AS (
        SELECT deal.category_id
        FROM deals deal
        INNER JOIN stores store ON store.id = deal.store_id AND store.status = 'active'
        INNER JOIN categories category ON category.id = deal.category_id AND category.status = 'active'
        LEFT JOIN branches assigned_branch ON assigned_branch.id = deal.branch_id
        JOIN LATERAL (
          SELECT branch.id
          FROM branches branch
          WHERE branch.status = 'active'
            AND branch.latitude IS NOT NULL AND branch.longitude IS NOT NULL
            AND branch.latitude BETWEEN -90 AND 90 AND branch.longitude BETWEEN -180 AND 180
            AND ((deal.branch_id IS NOT NULL AND branch.id = deal.branch_id)
              OR (deal.branch_id IS NULL AND branch.store_id = deal.store_id))
          LIMIT 1
        ) nearest ON true
        WHERE deal.status = 'active' AND deal.start_date <= ${date}::date AND deal.end_date >= ${date}::date
          AND (deal.branch_id IS NULL OR deal.scope <> 'branch' OR assigned_branch.status = 'active')
      ), nearby_store_categories AS (
        SELECT store.category_id
        FROM stores store
        JOIN LATERAL (
          SELECT branch.id
          FROM branches branch
          WHERE branch.store_id = store.id AND branch.status = 'active'
            AND branch.latitude IS NOT NULL AND branch.longitude IS NOT NULL
            AND branch.latitude BETWEEN -90 AND 90 AND branch.longitude BETWEEN -180 AND 180
          LIMIT 1
        ) nearest ON true
        WHERE store.status = 'active'
      ), category_ids AS (
        SELECT category_id FROM nearby_offer_categories
        UNION
        SELECT category_id FROM nearby_store_categories
      )
      SELECT category.id, category.name_ar AS name
      FROM categories category
      INNER JOIN category_ids ON category_ids.category_id = category.id
      WHERE category.status = 'active'
      ORDER BY category.sort_order ASC, category.name_ar ASC
    `);
    return { categories: rows };
  }

  /**
   * One public, bounded source for the empty General Search category grid.
   * It delegates counting to the current Offer and Store facet paths so this
   * response cannot drift from their branch-aware eligibility rules.
   */
  async searchCategoryAvailability(
    query: PublicSearchCategoryAvailabilityQueryDto,
  ) {
    await this.assertLocation(query);
    const nearby = query.lat != null && query.lng != null;
    if (nearby && (query.cityId || query.areaId)) {
      throw new BadRequestException(
        "nearby availability cannot be combined with city or area filters",
      );
    }

    const [offerResult, storeResult, categories] = await Promise.all([
      this.listOffers(
        Object.assign(new PublicOffersQueryDto(), query, {
          nearby,
          page: 1,
          limit: 1,
        }),
      ),
      this.listStores(
        Object.assign(new PublicStoresQueryDto(), query, {
          page: 1,
          limit: 1,
        }),
      ),
      this.prisma.category.findMany({
        where: { status: "active" },
        orderBy: [{ sortOrder: "asc" }, { nameAr: "asc" }],
        select: { id: true },
      }),
    ]);
    const offerCounts = new Map(
      offerResult.facets.categories.map((facet) => [facet.id, facet.count]),
    );
    const storeCounts = new Map(
      storeResult.facets.categories.map((facet) => [facet.id, facet.count]),
    );
    const areaIds = new Set([
      ...offerResult.facets.areas.map((facet) => facet.id),
      ...storeResult.facets.areas.map((facet) => facet.id),
    ]);
    const offerAreaCounts = new Map(
      offerResult.facets.areas.map((facet) => [facet.id, facet.count]),
    );
    const storeAreaCounts = new Map(
      storeResult.facets.areas.map((facet) => [facet.id, facet.count]),
    );
    return {
      categories: categories.map((category) => ({
        categoryId: category.id,
        offerCount: offerCounts.get(category.id) ?? 0,
        storeCount: storeCounts.get(category.id) ?? 0,
      })),
      areas: [...areaIds].map((areaId) => ({
        areaId,
        offerCount: offerAreaCounts.get(areaId) ?? 0,
        storeCount: storeAreaCounts.get(areaId) ?? 0,
      })),
    };
  }

  async nearestActiveBranchesForStores(
    input: NearestActiveBranchesInput,
  ): Promise<NearestActiveBranch[]> {
    const storeIds = [...new Set(input.storeIds)];
    if (storeIds.length === 0) return [];

    const branches = await this.prisma.branch.findMany({
      where: {
        storeId: { in: storeIds },
        status: "active",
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

      const distanceKm = haversineDistanceKm(
        userCoordinates,
        branchCoordinates,
      );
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
    await this.publishing.markExpiredOffersForPublicRead();
    const [cities, areas, locationCounts] = await Promise.all([
      this.prisma.city.findMany({
        where: { status: "active" },
        orderBy: [{ sortOrder: "asc" }, { nameAr: "asc" }],
        select: { id: true, nameAr: true, sortOrder: true },
      }),
      this.prisma.area.findMany({
        where: { status: "active" },
        orderBy: [{ sortOrder: "asc" }, { nameAr: "asc" }],
        select: { id: true, cityId: true, nameAr: true },
      }),
      this.activeOfferLocationCounts(),
    ]);
    const cityCounts = new Map(
      locationCounts.cities.map((item) => [item.id, item.count]),
    );
    const areaCounts = new Map(
      locationCounts.areas.map((item) => [item.id, item.count]),
    );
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

  private async activeOfferLocationCounts(now = new Date()) {
    const today = this.publishing.publishingDate(now);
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
          AND deal.start_date <= ${today}::date
          AND deal.end_date >= ${today}::date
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
      cities: cities.map((item) => ({
        id: item.id,
        count: Number(item.count),
      })),
      areas: areas.map((item) => ({ id: item.id, count: Number(item.count) })),
    };
  }

  async home(query: PublicLocationQueryDto) {
    await this.assertLocation(query);
    await this.publishing.markExpiredOffersForPublicRead();
    const baseWhere = await this.publishing.publishableWhere();
    const locationWhere = await this.offerLocationWhere(query);
    const where = this.andWhere(baseWhere, locationWhere);
    const [featured, latest, categories, deals, categoryCounts] =
      await Promise.all([
        this.prisma.deal.findMany({
          where: this.andWhere(where, { isFeatured: true }),
          orderBy: [{ shareCount: "desc" }, { createdAt: "desc" }],
          take: 10,
        }),
        this.prisma.deal.findMany({
          where,
          orderBy: { createdAt: "desc" },
          take: 20,
        }),
        this.categories.listCategories(),
        this.prisma.deal.findMany({
          where,
          select: { storeId: true },
          distinct: ["storeId"],
        }),
        this.prisma.deal.groupBy({
          by: ["categoryId"],
          where,
          _count: { _all: true },
        }),
      ]);
    const storeIds = deals.map((deal) => deal.storeId);
    const rankedStoreIds =
      storeIds.length === 0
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
    const fetchedStores =
      rankedStoreIds.length === 0
        ? []
        : await this.prisma.store.findMany({
            where: { id: { in: rankedStoreIds }, status: "active" },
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
            where: { id: query.cityId, status: "active" },
            select: { id: true, nameAr: true },
          })
        : null,
      featuredOffers: await this.mapOffers(featured),
      latestOffers: await this.mapOffers(latest),
      categories: categories.map((category) => ({
        ...category,
        activeOffersCount:
          categoryCounts.find((count) => count.categoryId === category.id)
            ?._count._all ?? 0,
      })),
      stores: await this.storeSummaries(stores),
      storesTotal: storeIds.length,
    };
  }

  async listOffers(query: PublicOffersQueryDto) {
    await this.assertLocation(query);
    if (query.subcategoryId) {
      throw new BadRequestException();
    }
    await this.publishing.markExpiredOffersForPublicRead();
    const baseWhere = await this.publishing.publishableWhere();
    const filterWhere = await this.offerFilters(query);
    const todayWhere = this.todayWhere(query);
    const where = this.andWhere(
      baseWhere,
      filterWhere,
      this.minimumDiscountWhere(query.minDiscount),
      todayWhere,
    );
    const nearby = query.sort === "nearby" || query.nearby === true;
    if (nearby) {
      if (query.lat == null || query.lng == null) {
        throw new BadRequestException("nearby sort requires lat and lng");
      }
      const nearbyPage = await this.nearbyOfferPage(query);
      const deals = nearbyPage.items.length
        ? await this.prisma.deal.findMany({
            where: { id: { in: nearbyPage.items.map((item) => item.id) } },
          })
        : [];
      const byId = new Map(deals.map((deal) => [deal.id, deal]));
      const mapped = await this.mapOffers(
        nearbyPage.items.flatMap((item) => {
          const deal = byId.get(item.id);
          return deal ? [deal] : [];
        }),
        query.sort === "highest_discount",
      );
      const metadataById = new Map(
        nearbyPage.items.map((item) => [item.id, item]),
      );
      return {
        items: mapped.map((item) => {
          const metadata = metadataById.get(item.id);
          return metadata?.nearestBranchId == null ||
            metadata.distanceKm == null ||
            metadata.navigationLatitude == null ||
            metadata.navigationLongitude == null
            ? item
            : {
                ...item,
                nearestBranchId: metadata.nearestBranchId,
                distanceKm: metadata.distanceKm,
                navigationBranchId: metadata.nearestBranchId,
                navigationLatitude: metadata.navigationLatitude,
                navigationLongitude: metadata.navigationLongitude,
              };
        }),
        pagination: this.pagination(query.page, query.limit, nearbyPage.total),
        facets: await this.nearbyOfferFacets(query),
      };
    }
    const orderBy = this.offerOrder(query.sort, query.minDiscount);
    const [filteredTotal, deals, facets] = await Promise.all([
      query.categoryId ? this.prisma.deal.count({ where }) : undefined,
      this.prisma.deal.findMany({
        where,
        orderBy,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.offerFacets(query, baseWhere, todayWhere, where),
    ]);
    // The category groups cover the result predicate when no category is
    // selected. Reuse their total instead of scanning those offers again.
    const total = filteredTotal ?? facets.categoriesTotal;

    return {
      items: await this.mapOffers(deals, query.sort === "highest_discount"),
      pagination: this.pagination(query.page, query.limit, total),
      facets: { ...facets, areasTotal: facets.areasTotal ?? total },
    };
  }

  private async offerFacets(
    query: PublicOffersQueryDto,
    baseWhere: Prisma.DealWhereInput,
    todayWhere: Prisma.DealWhereInput,
    resultWhere: Prisma.DealWhereInput,
  ) {
    const categoryQuery = Object.assign(new PublicOffersQueryDto(), query, {
      categoryId: undefined,
    });
    const categoryWhere = query.categoryId ? this.andWhere(
      baseWhere,
      await this.offerFilters(categoryQuery),
      this.minimumDiscountWhere(query.minDiscount),
      todayWhere,
    ) : resultWhere;
    const categories = await this.prisma.category.findMany({
      where: { status: "active" },
      orderBy: [{ sortOrder: "asc" }, { nameAr: "asc" }],
      select: { id: true, nameAr: true },
    });

    const areas = await this.prisma.area.findMany({
      where: { cityId: query.cityId, status: "active" },
      orderBy: [{ sortOrder: "asc" }, { nameAr: "asc" }],
      select: { id: true, nameAr: true },
    });

    // The area facet is disjunctive: it keeps every active constraint except
    // the selected area itself.  Its structured location predicate must stay
    // identical to the one used by the paginated result query.
    const areaQuery = Object.assign(new PublicOffersQueryDto(), query, {
      areaId: undefined,
    });
    // Location filters and date-window filters have distinct predicates in
    // the two facet paths. Share the scan only for the common text-search case.
    const shareMatch = areas.length > 0 && !query.categoryId && !query.cityId &&
      !query.areaId && !query.createdToday && !query.endingToday &&
      this.searchTerms(query.q).length > 0;
    const counts = await this.offerAreaFacetCounts(
      areaQuery,
      areas.map((area) => area.id),
      shareMatch,
    );
    const categoryCounts = shareMatch
      ? counts.categories
      : new Map((await this.prisma.deal.groupBy({
          by: ["categoryId"],
          where: categoryWhere,
          _count: { _all: true },
        })).map((category) => [category.categoryId, category._count._all]));
    const categoriesTotal = [...categoryCounts.values()].reduce((sum, count) => sum + count, 0);
    const areaCounts = areas.map((area) => ({
      id: area.id,
      name: area.nameAr,
      count: counts.areas.get(area.id) ?? 0,
    }));
    // Without a selected area, the caller reuses the pagination total.
    const areasTotal = query.areaId ? await this.prisma.deal.count({
      where: this.andWhere(
        baseWhere,
        await this.offerFilters(areaQuery),
        this.minimumDiscountWhere(query.minDiscount),
        todayWhere,
      ),
    }) : undefined;

    return {
      categories: categories.map((category) => ({
        id: category.id,
        name: category.nameAr,
        count: categoryCounts.get(category.id) ?? 0,
      })),
      areas: areaCounts,
      categoriesTotal,
      areasTotal,
    };
  }

  private async nearbyOfferFacets(query: PublicOffersQueryDto) {
    const categoryQuery = Object.assign(new PublicOffersQueryDto(), query, {
      categoryId: undefined,
    });
    const conditions = await this.nearbyOfferConditions(categoryQuery);
    const rows = await this.prisma.$queryRaw<
      Array<{ id: string; name: string; count: bigint | number }>
    >(Prisma.sql`
      SELECT category.id, category.name_ar AS name, COUNT(DISTINCT deal.id) AS count
      FROM deals AS deal
      INNER JOIN stores AS store ON store.id = deal.store_id
      INNER JOIN categories AS category ON category.id = deal.category_id
      LEFT JOIN branches AS assigned_branch ON assigned_branch.id = deal.branch_id
      JOIN LATERAL (
        SELECT branch.id
        FROM branches AS branch
        WHERE branch.status = 'active'
          AND branch.latitude IS NOT NULL AND branch.longitude IS NOT NULL
          AND branch.latitude BETWEEN -90 AND 90 AND branch.longitude BETWEEN -180 AND 180
          AND (
            (deal.branch_id IS NOT NULL AND branch.id = deal.branch_id)
            OR (deal.branch_id IS NULL AND branch.store_id = deal.store_id)
          )
        LIMIT 1
      ) nearest ON true
      WHERE ${Prisma.join(conditions, " AND ")}
      GROUP BY category.id, category.name_ar
      ORDER BY category.name_ar ASC
    `);
    const categories = (rows ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      count: Number(row.count),
    }));
    return {
      categories,
      areas: [],
      categoriesTotal: categories.reduce(
        (total, category) => total + category.count,
        0,
      ),
      // Manual areas are not a Nearby eligibility context. Omitting them is
      // preferable to returning the normal location facet counts here.
      areasTotal: 0,
    };
  }

  private async storeFacets(
    query: PublicStoresQueryDto,
    qualifyingStoreIds: string[],
    eligibleStoreIds = qualifyingStoreIds,
  ) {
    const searchTerms = this.searchTerms(query.q);
    const categoryIds = searchTerms.length
      ? await this.matchingCategoryIds(searchTerms)
      : [];
    const locationIds = searchTerms.length
      ? await this.matchingLocationIds(searchTerms)
      : { cityIds: [], areaIds: [] };
    const branchSearchStoreIds = searchTerms.length
      ? [
          ...new Set(
            (
              await this.activeBranchContextsForSearch(
                searchTerms,
                locationIds.areaIds,
                query.cityId,
              )
            ).map((branch) => branch.storeId),
          ),
        ]
      : [];
    const baseWhere: Prisma.StoreWhereInput = {
      status: "active",
      cityId: query.cityId,
      id: { in: eligibleStoreIds },
      isFeatured: query.featured ? true : undefined,
      OR: searchTerms.length
        ? [
            ...this.stringSearch(searchTerms, [
              "nameAr",
              "normalizedName",
              "description",
              "address",
            ]),
            { categoryId: { in: categoryIds } },
            { cityId: { in: locationIds.cityIds } },
            { areaId: { in: locationIds.areaIds } },
            { id: { in: branchSearchStoreIds } },
          ]
        : undefined,
    };

    const categoryCounts = await this.prisma.store.groupBy({
      by: ["categoryId"],
      where: baseWhere,
      _count: { _all: true },
    });
    const categoriesTotal = await this.prisma.store.count({ where: baseWhere });
    const categories = await this.prisma.category.findMany({
      where: { status: "active" },
      orderBy: [{ sortOrder: "asc" }, { nameAr: "asc" }],
      select: { id: true, nameAr: true },
    });

    const areas = query.cityId
      ? await this.prisma.area.findMany({
          where: { cityId: query.cityId, status: "active" },
          orderBy: [{ sortOrder: "asc" }, { nameAr: "asc" }],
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
      branchSearchStoreIds,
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
    await this.publishing.markExpiredOffersForPublicRead();
    const publishableWhere = await this.publishing.publishableWhere();
    const { status: _activeStatus, ...pausedDetailEligibility } =
      publishableWhere;
    const where = {
      id,
      OR: [
        publishableWhere,
        { ...pausedDetailEligibility, status: "paused" },
      ],
    };
    const deal = await this.prisma.deal.findFirst({ where });
    if (!deal) {
      throw new NotFoundException();
    }
    return this.offerResponse(deal, true);
  }

  async activeOfferStoreId(id: string, now = new Date()): Promise<string | null> {
    const date = new Date(
      `${this.publishing.publishingDate(now)}T00:00:00.000Z`,
    );
    const offer = await this.prisma.deal.findFirst({
      where: {
        id,
        status: "active",
        startDate: { lte: date },
        endDate: { gte: date },
        store: { status: "active" },
        category: { status: "active" },
        OR: [
          { scope: "store", branchId: null },
          { scope: "branch", branch: { status: "active" } },
        ],
      },
      select: { storeId: true },
    });
    return offer?.storeId ?? null;
  }

  async favoriteOffer(id: string) {
    await this.publishing.markExpiredOffersForPublicRead();
    const deal = await this.prisma.deal.findUnique({ where: { id } });
    if (!deal) return null;

    if (deal.status === "active" || deal.status === "paused") {
      try {
        return await this.offerDetail(id);
      } catch (error) {
        if (!(error instanceof NotFoundException)) throw error;
      }
    }

    return {
      id: deal.id,
      status: deal.status === "expired" ? "expired" : "unavailable",
      pauseReason: deal.status === "paused" ? deal.pauseReason : undefined,
    };
  }

  async listStores(query: PublicStoresQueryDto) {
    await this.assertLocation(query);
    await this.publishing.markExpiredOffersForPublicRead();
    const searchTerms = this.searchTerms(query.q);
    const categoryIds = searchTerms.length
      ? await this.matchingCategoryIds(searchTerms)
      : [];
    const locationIds = searchTerms.length
      ? await this.matchingLocationIds(searchTerms)
      : { cityIds: [], areaIds: [] };
    const qualifyingStoreIds = await this.qualifyingStoreIds(
      query.hasOfferMinDiscount,
    );
    const matchedAreaBranches = query.areaId
      ? await this.activeBranchContextsForArea(query.cityId!, query.areaId)
      : [];
    const searchMatchedBranches = searchTerms.length
      ? await this.activeBranchContextsForSearch(
          searchTerms,
          locationIds.areaIds,
          query.cityId,
        )
      : [];
    const matchedBranchByStore = new Map<string, StoreBranchContext>();
    for (const branch of [...matchedAreaBranches, ...searchMatchedBranches]) {
      if (!matchedBranchByStore.has(branch.storeId)) {
        matchedBranchByStore.set(branch.storeId, branch);
      }
    }
    const branchSearchStoreIds = [
      ...new Set(searchMatchedBranches.map((branch) => branch.storeId)),
    ];
    const eligibleStoreIds = query.areaId
      ? qualifyingStoreIds.filter((id) => matchedBranchByStore.has(id))
      : qualifyingStoreIds;
    const where: Prisma.StoreWhereInput = {
      status: "active",
      categoryId: query.categoryId,
      cityId: query.cityId,
      id: { in: eligibleStoreIds },
      isFeatured: query.featured ? true : undefined,
      OR: searchTerms.length
        ? [
            ...this.stringSearch(searchTerms, [
              "nameAr",
              "normalizedName",
              "description",
              "address",
            ]),
            { categoryId: { in: categoryIds } },
            { cityId: { in: locationIds.cityIds } },
            { areaId: { in: locationIds.areaIds } },
            { id: { in: branchSearchStoreIds } },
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
            qualifyingStoreIds: eligibleStoreIds,
            branchSearchStoreIds,
          })
        : null;
    const [total, stores] = await Promise.all([
      nearbyPage
        ? Promise.resolve(nearbyPage.total)
        : this.prisma.store.count({ where }),
      nearbyPage
        ? this.prisma.store.findMany({
            where: {
              ...where,
              id: { in: nearbyPage.items.map((item) => item.id) },
            },
          })
        : this.prisma.store.findMany({
            where,
            orderBy: [{ isFeatured: "desc" }, { nameAr: "asc" }],
            skip: (query.page - 1) * query.limit,
            take: query.limit,
          }),
    ]);

    const orderedStores = nearbyPage
      ? nearbyPage.items.flatMap((item) => {
          const store = stores.find((candidate) => candidate.id === item.id);
          return store ? [store] : [];
        })
      : stores;

    const nearbyByStore = new Map(
      nearbyPage?.items.map((item) => [item.id, item]) ?? [],
    );
    const summaryContexts = new Map(
      orderedStores.map((store) => [
        store.id,
        {
          matchedBranch: matchedBranchByStore.get(store.id),
          nearbyBranch: nearbyByStore.get(store.id),
        },
      ]),
    );
    const items = await this.storeSummaries(orderedStores, summaryContexts);

    return {
      items,
      pagination: this.pagination(query.page, query.limit, total),
      facets:
        query.lat != null && query.lng != null
          ? await this.nearbyStoreFacets(query, qualifyingStoreIds)
          : await this.storeFacets(query, qualifyingStoreIds, eligibleStoreIds),
    };
  }

  private async nearbyStoreFacets(
    query: PublicStoresQueryDto,
    qualifyingStoreIds: string[],
  ) {
    const searchTerms = this.searchTerms(query.q);
    const categoryIds = searchTerms.length
      ? await this.matchingCategoryIds(searchTerms)
      : [];
    const locationIds = searchTerms.length
      ? await this.matchingLocationIds(searchTerms)
      : { cityIds: [], areaIds: [] };
    const branchSearchStoreIds = searchTerms.length
      ? [
          ...new Set(
            (
              await this.activeBranchContextsForSearch(
                searchTerms,
                locationIds.areaIds,
                query.cityId,
              )
            ).map((branch) => branch.storeId),
          ),
        ]
      : [];
    const conditions: Prisma.Sql[] = [Prisma.sql`s."status" = 'active'`];
    if (query.featured) conditions.push(Prisma.sql`s."is_featured" = true`);
    conditions.push(this.sqlUuidIn(Prisma.sql`s."id"`, qualifyingStoreIds));
    if (searchTerms.length) {
      const matches = searchTerms.flatMap((term) => [
        Prisma.sql`s."name_ar" ILIKE ${`%${term}%`}`,
        Prisma.sql`s."normalized_name" ILIKE ${`%${term}%`}`,
        Prisma.sql`s."description" ILIKE ${`%${term}%`}`,
        Prisma.sql`s."address" ILIKE ${`%${term}%`}`,
      ]);
      if (categoryIds.length) {
        matches.push(
          Prisma.sql`s."category_id" IN (${Prisma.join(
            categoryIds.map((id) => Prisma.sql`${id}::uuid`),
          )})`,
        );
      }
      if (locationIds.cityIds.length) {
        matches.push(
          Prisma.sql`s."city_id" IN (${Prisma.join(
            locationIds.cityIds.map((id) => Prisma.sql`${id}::uuid`),
          )})`,
        );
      }
      if (locationIds.areaIds.length) {
        matches.push(
          Prisma.sql`s."area_id" IN (${Prisma.join(
            locationIds.areaIds.map((id) => Prisma.sql`${id}::uuid`),
          )})`,
        );
      }
      if (branchSearchStoreIds.length) {
        matches.push(this.sqlUuidIn(Prisma.sql`s."id"`, branchSearchStoreIds));
      }
      conditions.push(Prisma.sql`(${Prisma.join(matches, " OR ")})`);
    }
    const rows = await this.prisma.$queryRaw<
      Array<{ id: string; name: string; count: bigint | number }>
    >(Prisma.sql`
      SELECT category.id, category.name_ar AS name, COUNT(DISTINCT s.id) AS count
      FROM stores s
      INNER JOIN categories category ON category.id = s.category_id
      JOIN LATERAL (
        SELECT branch.id
        FROM branches branch
        WHERE branch.store_id = s.id AND branch.status = 'active'
          AND branch.latitude IS NOT NULL AND branch.longitude IS NOT NULL
          AND branch.latitude BETWEEN -90 AND 90 AND branch.longitude BETWEEN -180 AND 180
        LIMIT 1
      ) nearest ON true
      WHERE ${Prisma.join(conditions, " AND ")}
      GROUP BY category.id, category.name_ar
      ORDER BY category.name_ar ASC
    `);
    const categories = (rows ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      count: Number(row.count),
    }));
    return {
      categories,
      areas: [],
      categoriesTotal: categories.reduce(
        (total, category) => total + category.count,
        0,
      ),
      areasTotal: 0,
    };
  }

  async storeDetail(id: string) {
    await this.publishing.markExpiredOffersForPublicRead();
    const store = await this.prisma.store.findFirst({
      where: { id, status: "active" },
    });
    if (!store) {
      throw new NotFoundException();
    }
    const [branches, deals] = await Promise.all([
      this.prisma.branch.findMany({
        where: { storeId: id, status: "active" },
        orderBy: { createdAt: "asc" },
      }),
      this.prisma.deal.findMany({
        where: this.andWhere(await this.publishing.publishableWhere(), {
          storeId: id,
        }),
        orderBy: { createdAt: "desc" },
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
      shareUrl: storeShareUrl(store.id),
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

  async favoriteStore(id: string) {
    await this.publishing.markExpiredOffersForPublicRead();
    const store = await this.prisma.store.findUnique({ where: { id } });
    if (!store) return null;
    if (store.status === "active") {
      return this.storeDetail(id);
    }
    return {
      ...(await this.storeSummary(store)),
      availabilityStatus: "unavailable",
    };
  }

  private async nearbyStorePage(input: {
    query: PublicStoresQueryDto;
    searchTerms: string[];
    categoryIds: string[];
    locationIds: { cityIds: string[]; areaIds: string[] };
    qualifyingStoreIds: string[];
    branchSearchStoreIds: string[];
  }): Promise<{
    total: number;
    items: NearbyStorePageItem[];
  }> {
    const {
      query,
      searchTerms,
      categoryIds,
      locationIds,
      qualifyingStoreIds,
      branchSearchStoreIds,
    } = input;
    const conditions: Prisma.Sql[] = [Prisma.sql`s."status" = 'active'`];
    if (query.categoryId)
      conditions.push(Prisma.sql`s."category_id" = ${query.categoryId}::uuid`);
    if (query.cityId)
      conditions.push(Prisma.sql`s."city_id" = ${query.cityId}::uuid`);
    if (query.featured) conditions.push(Prisma.sql`s."is_featured" = true`);
    conditions.push(this.sqlUuidIn(Prisma.sql`s."id"`, qualifyingStoreIds));
    if (searchTerms.length) {
      const matches = searchTerms.flatMap((term) => [
        Prisma.sql`s."name_ar" ILIKE ${`%${term}%`}`,
        Prisma.sql`s."normalized_name" ILIKE ${`%${term}%`}`,
        Prisma.sql`s."description" ILIKE ${`%${term}%`}`,
        Prisma.sql`s."address" ILIKE ${`%${term}%`}`,
      ]);
      if (categoryIds.length)
        matches.push(
          Prisma.sql`s."category_id" IN (${Prisma.join(categoryIds.map((id) => Prisma.sql`${id}::uuid`))})`,
        );
      if (locationIds.cityIds.length)
        matches.push(
          Prisma.sql`s."city_id" IN (${Prisma.join(locationIds.cityIds.map((id) => Prisma.sql`${id}::uuid`))})`,
        );
      if (locationIds.areaIds.length)
        matches.push(
          Prisma.sql`s."area_id" IN (${Prisma.join(locationIds.areaIds.map((id) => Prisma.sql`${id}::uuid`))})`,
        );
      if (branchSearchStoreIds.length)
        matches.push(this.sqlUuidIn(Prisma.sql`s."id"`, branchSearchStoreIds));
      conditions.push(Prisma.sql`(${Prisma.join(matches, " OR ")})`);
    }

    const items = await this.prisma.$queryRaw<NearbyStorePageItem[]>(Prisma.sql`
      SELECT s."id", nearest."branchId", nearest."branchName",
        nearest."branchAreaId", nearest."branchAreaName", nearest."branchAddress",
        nearest."distanceKm"
      FROM "stores" s
      JOIN LATERAL (
        SELECT b."id" AS "branchId", b."name" AS "branchName",
          b."area_id" AS "branchAreaId", area."name_ar" AS "branchAreaName",
          b."address" AS "branchAddress",
          6371.0088 * acos(LEAST(1.0, GREATEST(-1.0,
          cos(radians(${query.lat!})) * cos(radians(b."latitude"::double precision)) *
          cos(radians(b."longitude"::double precision) - radians(${query.lng!})) +
          sin(radians(${query.lat!})) * sin(radians(b."latitude"::double precision))
        ))) AS "distanceKm"
        FROM "branches" b
        LEFT JOIN "areas" area ON area."id" = b."area_id"
        WHERE b."store_id" = s."id" AND b."status" = 'active'
          AND b."latitude" IS NOT NULL AND b."longitude" IS NOT NULL
          AND b."latitude" BETWEEN -90 AND 90 AND b."longitude" BETWEEN -180 AND 180
        ORDER BY "distanceKm" ASC, b."id" ASC
        LIMIT 1
      ) nearest ON true
      WHERE ${Prisma.join(conditions, " AND ")}
      ORDER BY nearest."distanceKm" ASC,
        s."is_featured" DESC, s."name_ar" ASC
      OFFSET ${(query.page - 1) * query.limit} LIMIT ${query.limit}
    `);
    const countRows = await this.prisma.$queryRaw<
      Array<{ total: bigint | number }>
    >(Prisma.sql`
      SELECT COUNT(*) AS total
      FROM "stores" s
      JOIN LATERAL (
        SELECT b."id"
        FROM "branches" b
        WHERE b."store_id" = s."id" AND b."status" = 'active'
          AND b."latitude" IS NOT NULL AND b."longitude" IS NOT NULL
          AND b."latitude" BETWEEN -90 AND 90 AND b."longitude" BETWEEN -180 AND 180
        LIMIT 1
      ) nearest ON true
      WHERE ${Prisma.join(conditions, " AND ")}
    `);
    return { total: Number(countRows[0]?.total ?? 0), items };
  }

  private async nearbyOfferPage(query: PublicOffersQueryDto): Promise<{
    total: number;
    items: Array<{
      id: string;
      nearestBranchId: string | null;
      distanceKm: number | null;
      navigationLatitude: number | null;
      navigationLongitude: number | null;
    }>;
  }> {
    const conditions = await this.nearbyOfferConditions(query);
    const pageRows = await this.prisma.$queryRaw<
      Array<{
        id: string;
        nearestBranchId: string | null;
        distanceKm: number | null;
        navigationLatitude: number | null;
        navigationLongitude: number | null;
      }>
    >(Prisma.sql`
      SELECT deal.id, nearest.id AS "nearestBranchId", nearest."distanceKm",
        nearest."navigationLatitude", nearest."navigationLongitude"
      FROM deals AS deal
      INNER JOIN stores AS store ON store.id = deal.store_id
      INNER JOIN categories AS category ON category.id = deal.category_id
      LEFT JOIN branches AS assigned_branch ON assigned_branch.id = deal.branch_id
      JOIN LATERAL (
        SELECT branch.id,
          branch.latitude::double precision AS "navigationLatitude",
          branch.longitude::double precision AS "navigationLongitude",
          6371.0088 * acos(LEAST(1.0, GREATEST(-1.0,
            cos(radians(${query.lat!})) * cos(radians(branch.latitude::double precision)) *
            cos(radians(branch.longitude::double precision) - radians(${query.lng!})) +
            sin(radians(${query.lat!})) * sin(radians(branch.latitude::double precision))
          ))) AS "distanceKm"
        FROM branches AS branch
        WHERE branch.status = 'active'
          AND branch.latitude IS NOT NULL AND branch.longitude IS NOT NULL
          AND branch.latitude BETWEEN -90 AND 90
          AND branch.longitude BETWEEN -180 AND 180
          AND (
            (deal.branch_id IS NOT NULL AND branch.id = deal.branch_id)
            OR (deal.branch_id IS NULL AND branch.store_id = deal.store_id)
          )
        ORDER BY "distanceKm" ASC, branch.id ASC
        LIMIT 1
      ) nearest ON true
      WHERE ${Prisma.join(conditions, " AND ")}
      ORDER BY ${this.nearbyOfferOrder(query.sort)}
      OFFSET ${(query.page - 1) * query.limit} LIMIT ${query.limit}
    `);
    const countRows = await this.prisma.$queryRaw<
      Array<{ total: bigint | number }>
    >(
      Prisma.sql`
        SELECT COUNT(*) AS total
        FROM deals AS deal
        INNER JOIN stores AS store ON store.id = deal.store_id
        INNER JOIN categories AS category ON category.id = deal.category_id
        LEFT JOIN branches AS assigned_branch ON assigned_branch.id = deal.branch_id
        JOIN LATERAL (
          SELECT branch.id
          FROM branches AS branch
          WHERE branch.status = 'active'
            AND branch.latitude IS NOT NULL AND branch.longitude IS NOT NULL
            AND branch.latitude BETWEEN -90 AND 90 AND branch.longitude BETWEEN -180 AND 180
            AND (
              (deal.branch_id IS NOT NULL AND branch.id = deal.branch_id)
              OR (deal.branch_id IS NULL AND branch.store_id = deal.store_id)
            )
          LIMIT 1
        ) nearest ON true
        WHERE ${Prisma.join(conditions, " AND ")}
      `,
    );
    return { total: Number(countRows[0]?.total ?? 0), items: pageRows };
  }

  private async nearbyOfferConditions(
    query: PublicOffersQueryDto,
  ): Promise<Prisma.Sql[]> {
    const now = new Date();
    const today = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const conditions: Prisma.Sql[] = [
      Prisma.sql`deal.status = 'active'`,
      Prisma.sql`store.status = 'active'`,
      Prisma.sql`category.status = 'active'`,
      Prisma.sql`deal.start_date <= ${today}::date`,
      Prisma.sql`deal.end_date >= ${today}::date`,
      Prisma.sql`(deal.branch_id IS NULL OR deal.scope <> 'branch' OR assigned_branch.status = 'active')`,
    ];
    if (query.categoryId)
      conditions.push(
        Prisma.sql`deal.category_id = ${this.sqlUuid(query.categoryId)}`,
      );
    if (query.storeId)
      conditions.push(
        Prisma.sql`deal.store_id = ${this.sqlUuid(query.storeId)}`,
      );
    if (query.branchId)
      conditions.push(
        Prisma.sql`deal.branch_id = ${this.sqlUuid(query.branchId)}`,
      );
    if (query.minDiscount !== undefined) {
      conditions.push(Prisma.sql`deal.discount_type = 'percentage'`);
      conditions.push(Prisma.sql`deal.discount_value >= ${query.minDiscount}`);
    }
    if (query.createdToday || query.endingToday) {
      const start = new Date(query.dayStartUtc!);
      const end = new Date(query.dayEndUtc!);
      if (query.createdToday)
        conditions.push(
          Prisma.sql`deal.created_at >= ${start} AND deal.created_at < ${end}`,
        );
      if (query.endingToday)
        conditions.push(
          Prisma.sql`deal.end_date >= ${start} AND deal.end_date < ${end}`,
        );
    }
    if (
      !query.nearby &&
      query.sort !== "nearby" &&
      (query.cityId || query.areaId)
    ) {
      const branches = await this.prisma.branch.findMany({
        where: { cityId: query.cityId, areaId: query.areaId, status: "active" },
        select: { id: true, storeId: true },
      });
      const branchIds = branches.map((branch) => branch.id);
      const storeIds = [...new Set(branches.map((branch) => branch.storeId))];
      conditions.push(Prisma.sql`(
        ${this.sqlUuidIn(Prisma.sql`deal.branch_id`, branchIds)}
        OR (deal.branch_id IS NULL AND ${this.sqlUuidIn(Prisma.sql`deal.store_id`, storeIds)})
      )`);
    }
    if (query.q) {
      const searchTerms = this.searchTerms(query.q);
      const discountValues = this.discountValues(searchTerms);
      const [stores, categories, subcategories, branches, locationIds] =
        await Promise.all([
          this.matchingStoreIds(searchTerms),
          this.matchingCategoryIds(searchTerms),
          this.matchingSubcategoryIds(searchTerms),
          this.matchingBranchIds(searchTerms),
          this.matchingLocationIds(searchTerms),
        ]);
      const matches = [
        ...this.dealTextMatches(searchTerms),
        this.sqlIn(Prisma.sql`deal.discount_value`, discountValues),
        this.sqlUuidIn(Prisma.sql`deal.store_id`, stores),
        this.sqlUuidIn(Prisma.sql`deal.category_id`, categories),
        this.sqlUuidIn(Prisma.sql`deal.subcategory_id`, subcategories),
        this.sqlUuidIn(Prisma.sql`deal.branch_id`, branches),
        this.sqlUuidIn(Prisma.sql`deal.area_id`, locationIds.areaIds),
      ];
      conditions.push(Prisma.sql`(${Prisma.join(matches, " OR ")})`);
    }
    return conditions;
  }

  private nearbyOfferOrder(sort: PublicOffersQueryDto["sort"]): Prisma.Sql {
    if (sort === "latest") {
      return Prisma.sql`deal.created_at DESC, deal.id DESC`;
    }
    if (sort === "highest_discount") {
      return Prisma.sql`deal.discount_value DESC NULLS LAST, deal.end_date ASC, deal.created_at DESC, deal.id DESC`;
    }
    if (sort === "ending_soon") {
      return Prisma.sql`deal.end_date ASC, deal.created_at DESC, deal.id DESC`;
    }
    return Prisma.sql`nearest."distanceKm" ASC, deal.is_featured DESC, deal.end_date ASC, deal.created_at DESC, deal.id ASC`;
  }

  private sqlIn(
    column: Prisma.Sql,
    values: Array<string | number>,
  ): Prisma.Sql {
    return values.length
      ? Prisma.sql`${column} IN (${Prisma.join(values)})`
      : Prisma.sql`FALSE`;
  }

  private sqlUuidIn(column: Prisma.Sql, values: string[]): Prisma.Sql {
    return values.length
      ? Prisma.sql`${column} IN (${Prisma.join(values.map((value) => Prisma.sql`${value}::uuid`))})`
      : Prisma.sql`FALSE`;
  }

  private sqlUuid(value: string): Prisma.Sql {
    return Prisma.sql`${value}::uuid`;
  }

  /**
   * Offer text search. Literal terms (letters, digits, spaces, hyphens) are
   * matched against all text fields joined by a separator they cannot
   * contain, which gives the same results as matching each field and lets
   * the deals_search_text_trgm_idx trigram index serve it. Other terms keep
   * per-field matching so wildcards cannot span field boundaries.
   */
  private dealTextMatches(searchTerms: string[]): Prisma.Sql[] {
    const textFields = [
      "title",
      "description",
      "display_discount_label",
      "discount_type",
      "terms",
      "availability_note",
    ].map((field) => Prisma.raw(`deal.${field}`));
    if (searchTerms.every((term) => /^[\p{L}\p{N} -]+$/u.test(term))) {
      return [Prisma.sql`(${Prisma.join(
        textFields.map((field) => Prisma.sql`COALESCE(${field}, '')`),
        " || chr(1) || ",
      )}) ILIKE ANY (${searchTerms.map((term) => `%${term}%`)}::text[])`];
    }
    return textFields.flatMap((field) => this.sqlContains(field, searchTerms));
  }

  private sqlContains(column: Prisma.Sql, terms: string[]): Prisma.Sql[] {
    // % and _ in what people type are literal text, not wildcards: without
    // escaping, a search for "%%" matched every offer and store.
    return terms.map(
      (term) => Prisma.sql`${column} ILIKE ${`%${this.escapeLike(term)}%`}`,
    );
  }

  /** Makes %, _ and \ match literally in LIKE/ILIKE (default escape: \). */
  private escapeLike(term: string): string {
    return term.replace(/[\\%_]/g, "\\$&");
  }

  /**
   * Area/category counts change only when offers or stores change, yet this
   * query was the heaviest left on Home and the offer lists (about 50 ms at
   * 2,000 stores). Requests with the same filters share one result for 30 s;
   * paging and sorting do not affect it, so they are not part of the key.
   */
  private async offerAreaFacetCounts(
    query: PublicOffersQueryDto,
    areaIds: string[],
    includeCategories: boolean,
  ) {
    const key = JSON.stringify([
      this.publishing.publishingDate(),
      query.q ?? null,
      query.categoryId ?? null,
      query.storeId ?? null,
      query.branchId ?? null,
      query.cityId ?? null,
      query.minDiscount ?? null,
      query.createdToday ?? null,
      query.endingToday ?? null,
      query.dayStartUtc ?? null,
      query.dayEndUtc ?? null,
      areaIds,
      includeCategories,
    ]);
    const now = Date.now();
    const cached = this.facetCountCache.get(key);
    if (cached && cached.expiresAt > now) return cached.value;
    const value = this.computeOfferAreaFacetCounts(query, areaIds, includeCategories);
    if (this.facetCountCache.size >= FACET_CACHE_MAX_ENTRIES) {
      // Drop the oldest entry; Map keeps insertion order.
      this.facetCountCache.delete(this.facetCountCache.keys().next().value!);
    }
    this.facetCountCache.set(key, { expiresAt: now + FACET_CACHE_TTL_MS, value });
    // A failed query must not be served from the cache.
    value.catch(() => this.facetCountCache.delete(key));
    return value;
  }

  private async computeOfferAreaFacetCounts(
    query: PublicOffersQueryDto,
    areaIds: string[],
    includeCategories: boolean,
  ) {
    const areaCounts = new Map<string, number>();
    const categoryCounts = new Map<string, number>();
    if (!areaIds.length) return { areas: areaCounts, categories: categoryCounts };
    const searchTerms = this.searchTerms(query.q);
    const discountValues = this.discountValues(searchTerms);
    const [stores, categories, subcategories, branches, locationIds] =
      searchTerms.length
        ? await Promise.all([
            this.matchingStoreIds(searchTerms),
            this.matchingCategoryIds(searchTerms),
            this.matchingSubcategoryIds(searchTerms),
            this.matchingBranchIds(searchTerms),
            this.matchingLocationIds(searchTerms),
          ])
        : [[], [], [], [], { cityIds: [], areaIds: [] }];
    const now = new Date();
    const today = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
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
    if (query.categoryId)
      where.push(
        Prisma.sql`deal.category_id = ${this.sqlUuid(query.categoryId)}`,
      );
    if (query.storeId)
      where.push(Prisma.sql`deal.store_id = ${this.sqlUuid(query.storeId)}`);
    if (query.branchId)
      where.push(Prisma.sql`deal.branch_id = ${this.sqlUuid(query.branchId)}`);
    if (query.minDiscount !== undefined) {
      where.push(Prisma.sql`deal.discount_type = 'percentage'`);
      where.push(Prisma.sql`deal.discount_value >= ${query.minDiscount}`);
    }
    if (query.createdToday || query.endingToday) {
      const start = new Date(query.dayStartUtc!);
      const end = new Date(query.dayEndUtc!);
      if (query.createdToday)
        where.push(
          Prisma.sql`deal.created_at >= ${start} AND deal.created_at < ${end}`,
        );
      if (query.endingToday)
        where.push(
          Prisma.sql`deal.end_date >= ${start} AND deal.end_date < ${end}`,
        );
    }
    if (searchTerms.length) {
      const matches = [
        ...this.dealTextMatches(searchTerms),
        this.sqlIn(Prisma.sql`deal.discount_value`, discountValues),
        this.sqlUuidIn(Prisma.sql`deal.store_id`, stores),
        this.sqlUuidIn(Prisma.sql`deal.category_id`, categories),
        this.sqlUuidIn(Prisma.sql`deal.subcategory_id`, subcategories),
        this.sqlUuidIn(Prisma.sql`deal.branch_id`, branches),
        this.sqlUuidIn(Prisma.sql`deal.area_id`, locationIds.areaIds),
      ];
      where.push(Prisma.sql`(${Prisma.join(matches, " OR ")})`);
    }
    const rows = await this.prisma.$queryRaw<
      Array<{ id: string; count: bigint | number; kind: "area" | "category" }>
    >(
      Prisma.sql`
        WITH qualifying_offers AS (
          SELECT deal.store_id, deal.branch_id, deal.category_id,
            branch.area_id AS branch_area_id, branch.city_id AS branch_city_id,
            ((deal.scope = 'store' AND deal.branch_id IS NULL)
              OR (deal.scope = 'branch' AND branch.status = 'active')) AS publishable_scope
          FROM deals AS deal
          INNER JOIN stores AS store ON store.id = deal.store_id
          INNER JOIN categories AS category ON category.id = deal.category_id
          LEFT JOIN branches AS branch ON branch.id = deal.branch_id
          WHERE ${Prisma.join(where, " AND ")}
        ), store_offer_counts AS (
          SELECT store_id, COUNT(*) AS count
          FROM qualifying_offers
          WHERE branch_id IS NULL
          GROUP BY store_id
        ), active_store_areas AS (
          -- Deduplicate branch locations before applying the store's offer count.
          SELECT DISTINCT store_id, area_id
          FROM branches
          WHERE status = 'active'
            AND ${this.sqlUuidIn(Prisma.sql`area_id`, areaIds)}
            ${query.cityId ? Prisma.sql`AND city_id = ${this.sqlUuid(query.cityId)}` : Prisma.empty}
        ), canonical_offer_areas AS (
          SELECT branch_area_id AS area_id, COUNT(*) AS count
          FROM qualifying_offers
          WHERE branch_id IS NOT NULL
            AND ${this.sqlUuidIn(Prisma.sql`branch_area_id`, areaIds)}
            ${query.cityId ? Prisma.sql`AND branch_city_id = ${this.sqlUuid(query.cityId)}` : Prisma.empty}
          GROUP BY branch_area_id
          UNION ALL
          SELECT location.area_id, offer.count
          FROM store_offer_counts AS offer
          INNER JOIN active_store_areas AS location ON location.store_id = offer.store_id
        )
        SELECT area_id AS id, SUM(count)::bigint AS count, 'area' AS kind
        FROM canonical_offer_areas
        GROUP BY area_id
        ${includeCategories ? Prisma.sql`
          UNION ALL
          SELECT category_id AS id, COUNT(*) AS count, 'category' AS kind
          FROM qualifying_offers
          WHERE publishable_scope
          GROUP BY category_id
        ` : Prisma.empty}`,
    );
    for (const row of rows) {
      const counts = row.kind === "category" ? categoryCounts : areaCounts;
      counts.set(row.id, Number(row.count));
    }
    return { areas: areaCounts, categories: categoryCounts };
  }

  private async storeAreaFacetCounts(
    query: PublicStoresQueryDto,
    areaIds: string[],
    searchTerms: string[],
    categoryIds: string[],
    locationIds: { cityIds: string[]; areaIds: string[] },
    qualifyingStoreIds: string[],
    branchSearchStoreIds: string[],
  ): Promise<Map<string, number>> {
    if (!areaIds.length) return new Map();
    const where: Prisma.Sql[] = [Prisma.sql`store.status = 'active'`];
    if (query.cityId)
      where.push(Prisma.sql`store.city_id = ${this.sqlUuid(query.cityId)}`);
    if (query.categoryId)
      where.push(
        Prisma.sql`store.category_id = ${this.sqlUuid(query.categoryId)}`,
      );
    if (query.featured) where.push(Prisma.sql`store.is_featured = true`);
    where.push(this.sqlUuidIn(Prisma.sql`store.id`, qualifyingStoreIds));
    if (searchTerms.length) {
      const matches = [
        ...["name_ar", "normalized_name", "description", "address"].flatMap(
          (field) =>
            this.sqlContains(Prisma.raw(`store.${field}`), searchTerms),
        ),
        this.sqlUuidIn(Prisma.sql`store.category_id`, categoryIds),
        this.sqlUuidIn(Prisma.sql`store.city_id`, locationIds.cityIds),
        this.sqlUuidIn(Prisma.sql`store.area_id`, locationIds.areaIds),
        this.sqlUuidIn(Prisma.sql`store.id`, branchSearchStoreIds),
      ];
      where.push(Prisma.sql`(${Prisma.join(matches, " OR ")})`);
    }
    const rows = await this.prisma.$queryRaw<
      Array<{ id: string; count: bigint | number }>
    >(
      Prisma.sql`
        SELECT branch.area_id AS id, COUNT(DISTINCT store.id) AS count
        FROM stores AS store
        INNER JOIN branches AS branch
          ON branch.store_id = store.id AND branch.status = 'active'
        WHERE ${Prisma.join(where, " AND ")}
          AND ${this.sqlUuidIn(Prisma.sql`branch.area_id`, areaIds)}
        GROUP BY branch.area_id`,
    );
    return new Map(rows.map((row) => [row.id, Number(row.count)]));
  }

  private async offerFilters(
    query: PublicOffersQueryDto,
  ): Promise<Prisma.DealWhereInput> {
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
    const [stores, categories, subcategories, branches, locationIds] =
      await Promise.all([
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
          "title",
          "description",
          "displayDiscountLabel",
          "discountType",
          "terms",
          "availabilityNote",
        ]),
        ...discountValues.map((value) => ({
          discountValue: { equals: value },
        })),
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
      discountType: "percentage",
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

  private async qualifyingStoreIds(minDiscount?: number): Promise<string[]> {
    const deals = await this.prisma.deal.findMany({
      where: this.andWhere(
        await this.publishing.publishableWhere(),
        this.minimumDiscountWhere(minDiscount),
      ),
      select: { storeId: true },
      distinct: ["storeId"],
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
        status: "active",
        OR: [
          ...this.stringSearch(searchTerms, [
            "nameAr",
            "normalizedName",
            "description",
            "address",
          ]),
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
        status: "active",
        OR: this.stringSearch(searchTerms, ["nameAr", "slug"]),
      },
      select: { id: true },
    });
    return categories.map((category) => category.id);
  }

  private async matchingSubcategoryIds(
    searchTerms: string[],
  ): Promise<string[]> {
    if (!searchTerms.length) {
      return [];
    }
    const subcategories = await this.prisma.subcategory.findMany({
      where: {
        status: "active",
        OR: this.stringSearch(searchTerms, ["nameAr", "slug"]),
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
        status: "active",
        OR: [
          ...this.stringSearch(searchTerms, ["name", "address"]),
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
          status: "active",
          OR: this.stringSearch(searchTerms, ["nameAr"]),
        },
        select: { id: true },
      }),
      this.prisma.area.findMany({
        where: {
          status: "active",
          OR: this.stringSearch(searchTerms, ["nameAr"]),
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
  ): Array<Record<T, { contains: string; mode: "insensitive" }>> {
    return searchTerms.flatMap(
      (term) =>
        fields.map((field) => ({
          // Prisma passes `contains` to LIKE without escaping % and _.
          [field]: { contains: this.escapeLike(term), mode: "insensitive" },
        })) as Array<Record<T, { contains: string; mode: "insensitive" }>>,
    );
  }

  private searchTerms(query?: string): string[] {
    const normalized = this.normalizeSearch(query);
    if (!normalized) {
      return [];
    }
    const terms = new Set<string>([
      normalized,
      normalized.replace(/[%٪]/g, "").trim(),
      ...normalized.split(" ").filter((token) => token.length >= 2),
    ]);
    for (const term of [...terms]) {
      for (const synonym of this.searchSynonyms(term)) {
        terms.add(synonym);
      }
    }
    return [...terms].filter((term) => term.length >= 2);
  }

  private normalizeSearch(value?: string): string {
    return (value ?? "")
      .trim()
      .replace(/[٠-٩]/g, (digit) => `${"٠١٢٣٤٥٦٧٨٩".indexOf(digit)}`)
      .replace(/[۰-۹]/g, (digit) => `${"۰۱۲۳۴۵۶۷۸۹".indexOf(digit)}`)
      .replace(/٪/g, "%")
      .replace(/[أإآ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/ـ/g, "")
      .replace(/[^\p{L}\p{N}%]+/gu, " ")
      .replace(/\s+/g, " ");
  }

  normalizeSearchForAnalytics(value: string): string {
    return this.normalizeSearch(value);
  }

  private searchSynonyms(term: string): string[] {
    const normalizedTerm = this.normalizeSearch(term);
    const exactAliases = Object.entries(backendOnlyExactAliases).find(
      ([alias]) => this.normalizeSearch(alias) === normalizedTerm,
    );
    if (exactAliases) return [...exactAliases[1]];
    const matchingDefinition = searchIntentDefinitions.find((definition) =>
      [
        ...definition.forcing,
        ...(definition.contextual ?? []),
        ...definition.expand,
      ].some(
        (alias) => this.normalizeSearch(alias) === normalizedTerm,
      ),
    );
    if (matchingDefinition) return [...matchingDefinition.expand, matchingDefinition.slug];

    const multiCategory = Object.entries(backendOnlyMultiCategoryAliases).find(
      ([alias]) => this.normalizeSearch(alias) === normalizedTerm,
    );
    if (!multiCategory) return [];
    return multiCategory[1].flatMap((key) => {
      const definition = searchIntentDefinitions.find((item) => item.key === key);
      return definition == null ? [] : [definition.slug, ...definition.expand];
    });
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
        status: "active",
      },
      select: { id: true, storeId: true },
    });
    return {
      OR: [
        // An attached branch is authoritative. Store-level offers are
        // available through active matching branches of their store.
        {
          branchId: null,
          storeId: {
            in: [...new Set(branches.map((branch) => branch.storeId))],
          },
        },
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
        where: { id: query.cityId, status: "active" },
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
          status: "active",
        },
        select: { id: true },
      });
      if (!area) {
        throw new BadRequestException();
      }
    }
  }

  private async mapOffers(
    deals: Awaited<ReturnType<PrismaService["deal"]["findMany"]>>,
    canonicalPercentageLabels = false,
  ) {
    if (!deals.length) return [];

    const storeIds = [...new Set(deals.map((deal) => deal.storeId))];
    const categoryIds = [...new Set(deals.map((deal) => deal.categoryId))];
    const branchIds = [...new Set(deals.flatMap((deal) => deal.branchId ?? []))];
    const [stores, categories, branches, images] = await Promise.all([
      this.prisma.store.findMany({ where: { id: { in: storeIds } } }),
      this.prisma.category.findMany({ where: { id: { in: categoryIds } } }),
      branchIds.length
        ? this.prisma.branch.findMany({ where: { id: { in: branchIds } } })
        : [],
      this.prisma.$queryRaw<Array<{ dealId: string; mediaAssetId: string | null; imageUrl: string }>>(Prisma.sql`
        SELECT DISTINCT ON (deal_id) deal_id AS "dealId",
          media_asset_id AS "mediaAssetId", image_url AS "imageUrl"
        FROM deal_images
        WHERE status = 'uploaded'
          AND ${this.sqlUuidIn(Prisma.sql`deal_id`, deals.map((deal) => deal.id))}
        ORDER BY deal_id, created_at DESC, id DESC
      `),
    ]);
    const storesById = new Map(stores.map((store) => [store.id, store]));
    const categoriesById = new Map(categories.map((category) => [category.id, category]));
    const branchesById = new Map(branches.map((branch) => [branch.id, branch]));
    const imagesByDeal = new Map(images.map((image) => [image.dealId, image]));
    const logoIds = [...new Set(stores.flatMap((store) => store.logoImageId ?? []))];
    const logos = await this.media.storeLogoUrls(logoIds);
    return deals.map((deal) => {
      const store = storesById.get(deal.storeId);
      const category = categoriesById.get(deal.categoryId);
      if (!store || !category) throw new NotFoundException();
      const branch = deal.branchId ? branchesById.get(deal.branchId) ?? null : null;
      const logo = (store.logoImageId && logos.get(store.logoImageId)) ||
        { mainUrl: null, variantUrl: null };
      return this.formatOffer(
        deal, store, branch, category, imagesByDeal.get(deal.id) ?? null, logo,
        false, canonicalPercentageLabels,
      );
    });
  }

  private async offerResponse(
    deal: Awaited<ReturnType<PrismaService["deal"]["findFirstOrThrow"]>>,
    detail = false,
    canonicalPercentageLabel = false,
  ) {
    const [store, branch, category, image] = await Promise.all([
      this.prisma.store.findUniqueOrThrow({ where: { id: deal.storeId } }),
      deal.branchId
        ? this.prisma.branch.findUnique({ where: { id: deal.branchId } })
        : null,
      this.prisma.category.findUniqueOrThrow({
        where: { id: deal.categoryId },
      }),
      this.prisma.dealImage.findFirst({
        where: { dealId: deal.id, status: "uploaded" },
        orderBy: { createdAt: "desc" },
      }),
    ]);
    const logo = await this.media.storeMediaUrls(
      store.logoImageId,
      "store_logo",
    );
    return this.formatOffer(deal, store, branch, category, image, logo, detail, canonicalPercentageLabel);
  }

  private formatOffer(
    deal: Awaited<ReturnType<PrismaService["deal"]["findFirstOrThrow"]>>,
    store: Awaited<ReturnType<PrismaService["store"]["findUniqueOrThrow"]>>,
    branch: Awaited<ReturnType<PrismaService["branch"]["findUnique"]>>,
    category: Awaited<ReturnType<PrismaService["category"]["findUniqueOrThrow"]>>,
    image: { mediaAssetId: string | null; imageUrl: string } | null,
    logo: { mainUrl: string | null; variantUrl: string | null },
    detail: boolean,
    canonicalPercentageLabel: boolean,
  ) {
    const discountValue = this.number(deal.discountValue);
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
      discountValue,
      displayDiscountLabel: canonicalPercentageLabel
        ? this.publicDiscountLabel(
            deal.discountType,
            discountValue,
            deal.displayDiscountLabel,
          )
        : deal.displayDiscountLabel,
      priceBefore: this.number(deal.priceBefore),
      priceAfter: this.number(deal.priceAfter),
      startDate: deal.startDate.toISOString().slice(0, 10),
      endDate: deal.endDate.toISOString().slice(0, 10),
      createdAt: deal.createdAt.toISOString(),
      terms: detail ? deal.terms : undefined,
      availabilityNote: detail ? deal.availabilityNote : undefined,
      status: detail ? deal.status : undefined,
      pauseReason: detail && deal.status === "paused" ? deal.pauseReason : undefined,
      isFeatured: deal.isFeatured,
      popularity: deal.viewsCount + deal.shareCount + deal.saveCount,
      shareUrl: detail ? offerShareUrl(deal.id) : undefined,
      deepLink: detail ? `affario://offers/${deal.id}` : undefined,
    };
  }

  private async storeSummary(
    store: Awaited<ReturnType<PrismaService["store"]["findFirstOrThrow"]>>,
    context: {
      matchedBranch?: StoreBranchContext;
      nearbyBranch?: NearbyStorePageItem;
    } = {},
  ) {
    const [summary] = await this.storeSummaries(
      [store],
      new Map([[store.id, context]]),
    );
    if (!summary) throw new Error("Store summary was not produced");
    return summary;
  }

  private async storeSummaries(
    stores: Array<
      Awaited<ReturnType<PrismaService["store"]["findFirstOrThrow"]>>
    >,
    contexts: ReadonlyMap<
      string,
      {
        matchedBranch?: StoreBranchContext;
        nearbyBranch?: NearbyStorePageItem;
      }
    > = new Map(),
  ) {
    if (!stores.length) return [];

    const storeIds = [...new Set(stores.map((store) => store.id))];
    const categoryIds = [...new Set(stores.map((store) => store.categoryId))];
    const logoIds = [...new Set(stores.flatMap((store) => store.logoImageId ?? []))];
    const coverIds = [...new Set(stores.flatMap((store) => store.coverImageId ?? []))];
    const [categories, publishableWhere] = await Promise.all([
      this.prisma.category.findMany({
        where: { id: { in: categoryIds } },
        select: { id: true, nameAr: true, slug: true, icon: true },
      }),
      this.publishing.publishableWhere(),
    ]);
    const [offerCounts, branchCounts, logos, covers] = await Promise.all([
      this.prisma.deal.groupBy({
        by: ["storeId"],
        where: this.andWhere(publishableWhere, { storeId: { in: storeIds } }),
        _count: { _all: true },
      }),
      this.prisma.branch.groupBy({
        by: ["storeId"],
        where: { storeId: { in: storeIds }, status: "active" },
        _count: { _all: true },
      }),
      this.media.storeMediaUrlsBatch(logoIds, "store_logo"),
      this.media.storeMediaUrlsBatch(coverIds, "store_cover"),
    ]);
    const categoriesById = new Map(categories.map((category) => [category.id, category]));
    const offerCountsByStore = new Map(
      offerCounts.map((row) => [row.storeId, row._count._all]),
    );
    const branchCountsByStore = new Map(
      branchCounts.map((row) => [row.storeId, row._count._all]),
    );
    const emptyMedia = { mainUrl: null, variantUrl: null };

    return stores.map((store) => {
      const context = contexts.get(store.id) ?? {};
      const logo = store.logoImageId
        ? logos.get(store.logoImageId) ?? emptyMedia
        : emptyMedia;
      const cover = store.coverImageId
        ? covers.get(store.coverImageId) ?? emptyMedia
        : emptyMedia;
      return {
        id: store.id,
        nameAr: store.nameAr,
        logoImageId: store.logoImageId,
        logoImageUrl: logo.mainUrl,
        logoThumbnailUrl: logo.variantUrl,
        coverImageId: store.coverImageId,
        coverImageUrl: cover.mainUrl,
        coverCardImageUrl: cover.variantUrl,
        category: categoriesById.get(store.categoryId) ?? null,
        cityId: store.cityId,
        areaId: store.areaId,
        address: store.address,
        isFeatured: store.isFeatured,
        activeOfferCount: offerCountsByStore.get(store.id) ?? 0,
        branchCount: branchCountsByStore.get(store.id) ?? 0,
        ...(context.matchedBranch && {
          matchedBranchId: context.matchedBranch.branchId,
          matchedBranchName: context.matchedBranch.branchName,
          matchedBranchAreaId: context.matchedBranch.branchAreaId,
          matchedBranchAreaName: context.matchedBranch.branchAreaName,
          matchedBranchAddress: context.matchedBranch.branchAddress,
        }),
        ...(context.nearbyBranch && {
          nearestBranchId: context.nearbyBranch.branchId,
          nearestBranchName: context.nearbyBranch.branchName,
          nearestBranchAreaId: context.nearbyBranch.branchAreaId,
          nearestBranchAreaName: context.nearbyBranch.branchAreaName,
          nearestBranchAddress: context.nearbyBranch.branchAddress,
          distanceKm: context.nearbyBranch.distanceKm,
        }),
      };
    });
  }

  private async activeBranchContextsForArea(
    cityId: string,
    areaId: string,
  ): Promise<Array<StoreBranchContext & { storeId: string }>> {
    const [area, branches] = await Promise.all([
      this.prisma.area.findUnique({
        where: { id: areaId },
        select: { nameAr: true },
      }),
      this.prisma.branch.findMany({
        where: { cityId, areaId, status: "active" },
        orderBy: { id: "asc" },
        select: {
          id: true,
          storeId: true,
          name: true,
          areaId: true,
          address: true,
        },
      }),
    ]);
    return branches.map((branch) => ({
      storeId: branch.storeId,
      branchId: branch.id,
      branchName: branch.name,
      branchAreaId: branch.areaId,
      branchAreaName: area?.nameAr ?? null,
      branchAddress: branch.address,
    }));
  }

  private async activeBranchContextsForSearch(
    searchTerms: string[],
    areaIds: string[],
    cityId?: string,
  ): Promise<Array<StoreBranchContext & { storeId: string }>> {
    const branches = await this.prisma.branch.findMany({
      where: {
        status: "active",
        cityId,
        OR: [
          ...searchTerms.flatMap((term) => [
            { name: { contains: this.escapeLike(term), mode: "insensitive" as const } },
            { address: { contains: this.escapeLike(term), mode: "insensitive" as const } },
          ]),
          ...(areaIds.length ? [{ areaId: { in: areaIds } }] : []),
        ],
      },
      orderBy: { id: "asc" },
      select: {
        id: true,
        storeId: true,
        name: true,
        areaId: true,
        address: true,
      },
    });
    const areaIdsForNames = [
      ...new Set(
        branches.flatMap((branch) => (branch.areaId ? [branch.areaId] : [])),
      ),
    ];
    const areas = areaIdsForNames.length
      ? await this.prisma.area.findMany({
          where: { id: { in: areaIdsForNames } },
          select: { id: true, nameAr: true },
        })
      : [];
    const areaNames = new Map(areas.map((area) => [area.id, area.nameAr]));
    return branches.map((branch) => ({
      storeId: branch.storeId,
      branchId: branch.id,
      branchName: branch.name,
      branchAreaId: branch.areaId,
      branchAreaName: branch.areaId
        ? (areaNames.get(branch.areaId) ?? null)
        : null,
      branchAddress: branch.address,
    }));
  }

  private offerOrder(
    sort: PublicOffersQueryDto["sort"],
    minDiscount?: number,
  ): Prisma.DealOrderByWithRelationInput[] {
    if (sort === "ending_soon") {
      return [{ endDate: "asc" }, { createdAt: "desc" }, { id: "desc" }];
    }
    if (sort === "popular") {
      return [
        { viewsCount: "desc" },
        { shareCount: "desc" },
        { saveCount: "desc" },
        { id: "asc" },
      ];
    }
    if (sort === "highest_discount") {
      // The persisted discount value is the only truthful cross-type numeric field;
      // fixed amounts and percentages are not normalized or claimed comparable.
      return [
        { discountValue: "desc" },
        { endDate: "asc" },
        { createdAt: "desc" },
        { id: "desc" },
      ];
    }
    if (minDiscount !== undefined) {
      return [
        { discountValue: "desc" },
        { createdAt: "desc" },
        { endDate: "asc" },
        { id: "asc" },
      ];
    }
    return [{ createdAt: "desc" }, { id: "desc" }];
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

  private publicDiscountLabel(
    discountType: string | null,
    discountValue: number | null,
    displayDiscountLabel: string | null,
  ): string | null {
    if (discountType === "percentage" && discountValue !== null) {
      return `${discountValue}%`;
    }
    return displayDiscountLabel;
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
