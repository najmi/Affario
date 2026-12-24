Map<String, Object?> _map(Object? value) {
  if (value is! Map) return const <String, Object?>{};
  return value.map((key, item) => MapEntry(key.toString(), item));
}

List<Object?> _list(Object? value) =>
    value is List ? value.cast<Object?>() : const <Object?>[];

String? _string(Object? value) =>
    value is String && value.trim().isNotEmpty ? value : null;

String? _firstString(Iterable<Object?> values) {
  for (final value in values) {
    final text = _string(value);
    if (text != null) return text;
  }
  return null;
}

class PublicArea {
  const PublicArea({
    required this.id,
    required this.name,
    this.activeOffersCount = 0,
  });

  factory PublicArea.fromJson(Object? json) {
    final value = _map(json);
    return PublicArea(
      id: _string(value['id']) ?? '',
      name: _string(value['name']) ?? '',
      activeOffersCount: _nonNegativeInt(value['activeOffersCount']),
    );
  }

  final String id;
  final String name;
  final int activeOffersCount;
}

class PublicCity {
  const PublicCity({
    required this.id,
    required this.name,
    required this.areas,
    this.activeOffersCount = 0,
  });

  factory PublicCity.fromJson(Object? json) {
    final value = _map(json);
    return PublicCity(
      id: _string(value['id']) ?? '',
      name: _string(value['name']) ?? '',
      activeOffersCount: _nonNegativeInt(value['activeOffersCount']),
      areas: _list(value['areas'])
          .map(PublicArea.fromJson)
          .toList(growable: false),
    );
  }

  final String id;
  final String name;
  final int activeOffersCount;
  final List<PublicArea> areas;
}

class PublicLocationCatalog {
  const PublicLocationCatalog({required this.cities});

  factory PublicLocationCatalog.fromJson(Object? json) {
    final value = _map(json);
    return PublicLocationCatalog(
      cities: _list(value['cities'])
          .map(PublicCity.fromJson)
          .toList(growable: false),
    );
  }

  final List<PublicCity> cities;
}

class PublicSearchCategoryAvailability {
  const PublicSearchCategoryAvailability({
    required this.categoryId,
    required this.offerCount,
    required this.storeCount,
  });

  factory PublicSearchCategoryAvailability.fromJson(Object? json) {
    final value = _map(json);
    return PublicSearchCategoryAvailability(
      categoryId: _string(value['categoryId']) ?? '',
      offerCount: _nonNegativeInt(value['offerCount']),
      storeCount: _nonNegativeInt(value['storeCount']),
    );
  }

  final String categoryId;
  final int offerCount;
  final int storeCount;

  bool get hasContent => offerCount > 0 || storeCount > 0;
}

class PublicSearchAreaAvailability {
  const PublicSearchAreaAvailability({
    required this.areaId,
    required this.offerCount,
    required this.storeCount,
  });

  factory PublicSearchAreaAvailability.fromJson(Object? json) {
    final value = _map(json);
    return PublicSearchAreaAvailability(
      areaId: _string(value['areaId']) ?? '',
      offerCount: _nonNegativeInt(value['offerCount']),
      storeCount: _nonNegativeInt(value['storeCount']),
    );
  }

  final String areaId;
  final int offerCount;
  final int storeCount;

  int get combinedCount => offerCount + storeCount;
  bool get hasContent => combinedCount > 0;
}

class PublicSearchCategoryAvailabilityResponse {
  const PublicSearchCategoryAvailabilityResponse({
    required this.categories,
    required this.areas,
  });

  factory PublicSearchCategoryAvailabilityResponse.fromJson(Object? json) {
    final value = _map(json);
    return PublicSearchCategoryAvailabilityResponse(
      categories: _list(value['categories'])
          .map(PublicSearchCategoryAvailability.fromJson)
          .toList(growable: false),
      areas: _list(value['areas'])
          .map(PublicSearchAreaAvailability.fromJson)
          .toList(growable: false),
    );
  }

  final List<PublicSearchCategoryAvailability> categories;
  final List<PublicSearchAreaAvailability> areas;
}

class StoreSuggestionResult {
  const StoreSuggestionResult(
      {required this.id, required this.status, required this.requestCount});
  factory StoreSuggestionResult.fromJson(Object? json) {
    final value = _map(json);
    return StoreSuggestionResult(
        id: _string(value['id']) ?? '',
        status: _string(value['status']) ?? '',
        requestCount: _int(value['requestCount']));
  }
  final String id;
  final String status;
  final int requestCount;
}

String? _firstImageUrl(Map<String, Object?> value) {
  final image = _map(value['image'] ?? value['primaryImage']);
  final media = _map(value['media'] ?? value['mediaAsset']);
  final images = _list(value['images']);
  final firstImage =
      images.isEmpty ? const <String, Object?>{} : _map(images.first);

  return _firstString([
    value['imageUrl'],
    value['primaryImageUrl'],
    value['publicImageUrl'],
    image['imageUrl'],
    image['url'],
    image['publicUrl'],
    media['imageUrl'],
    media['url'],
    media['publicUrl'],
    firstImage['imageUrl'],
    firstImage['url'],
    firstImage['publicUrl'],
  ]);
}

String? _firstImageId(Map<String, Object?> value) {
  final image = _map(value['image'] ?? value['primaryImage']);
  final media = _map(value['media'] ?? value['mediaAsset']);
  final images = _list(value['images']);
  final firstImage =
      images.isEmpty ? const <String, Object?>{} : _map(images.first);

  return _firstString([
    value['imageId'],
    value['primaryImageId'],
    image['imageId'],
    image['id'],
    image['mediaAssetId'],
    media['id'],
    media['mediaAssetId'],
    firstImage['imageId'],
    firstImage['id'],
    firstImage['mediaAssetId'],
  ]);
}

int _int(Object? value, [int fallback = 0]) =>
    value is num ? value.toInt() : int.tryParse('$value') ?? fallback;

int _nonNegativeInt(Object? value) {
  final parsed = _int(value);
  return parsed < 0 ? 0 : parsed;
}

double? _double(Object? value) =>
    value is num ? value.toDouble() : double.tryParse('$value');

bool _bool(Object? value) => value is bool && value;

class PublicHomeResponse {
  const PublicHomeResponse({
    this.hero,
    this.cityContext,
    this.featuredOffers = const [],
    this.latestOffers = const [],
    this.categories = const [],
    this.stores = const [],
    this.storesTotal,
  });

  factory PublicHomeResponse.fromJson(Object? json) {
    final value = _map(json);
    return PublicHomeResponse(
      hero: value['hero'] == null ? null : _map(value['hero']),
      cityContext:
          value['cityContext'] == null ? null : _map(value['cityContext']),
      featuredOffers: _list(value['featuredOffers'])
          .map(PublicOffer.fromJson)
          .toList(growable: false),
      latestOffers: _list(value['latestOffers'])
          .map(PublicOffer.fromJson)
          .toList(growable: false),
      categories: _list(value['categories'])
          .map(Category.fromJson)
          .toList(growable: false),
      stores: _list(value['stores'])
          .map(PublicStoreSummary.fromJson)
          .toList(growable: false),
      storesTotal: value['storesTotal'] == null
          ? null
          : _nonNegativeInt(value['storesTotal']),
    );
  }

  final Map<String, Object?>? hero;
  final Map<String, Object?>? cityContext;
  final List<PublicOffer> featuredOffers;
  final List<PublicOffer> latestOffers;
  final List<Category> categories;
  final List<PublicStoreSummary> stores;
  final int? storesTotal;
}

class PublicOffer {
  const PublicOffer({
    required this.id,
    required this.title,
    this.description,
    this.scope,
    this.store,
    this.branch,
    this.category,
    this.subcategory,
    this.discountType,
    this.discountValue,
    this.displayDiscountLabel,
    this.priceBefore,
    this.priceAfter,
    this.startDate,
    this.endDate,
    this.createdAt,
    this.terms,
    this.availabilityNote,
    this.status,
    this.availabilityStatus,
    this.pauseReason,
    this.isFeatured = false,
    this.popularity = 0,
    this.imageId,
    this.imageUrl,
    this.shareUrl,
    this.deepLink,
    this.nearestBranchId,
    this.distanceKm,
    this.navigationBranchId,
    this.navigationLatitude,
    this.navigationLongitude,
  });

  factory PublicOffer.fromJson(Object? json) {
    final value = _map(json);
    return PublicOffer(
      id: _string(value['id']) ?? '',
      title: _string(value['title']) ?? '',
      description: _string(value['description']),
      scope: _string(value['scope']),
      store: value['store'] == null
          ? null
          : PublicStoreSummary.fromJson(value['store']),
      branch: value['branch'] == null
          ? null
          : PublicBranchSummary.fromJson(value['branch']),
      category: value['category'] == null
          ? null
          : PublicCategorySummary.fromJson(value['category']),
      subcategory: value['subcategory'] == null
          ? null
          : PublicCategorySummary.fromJson(value['subcategory']),
      discountType: _string(value['discountType']),
      discountValue: _double(value['discountValue']),
      displayDiscountLabel: _string(value['displayDiscountLabel']),
      priceBefore: _double(value['priceBefore']),
      priceAfter: _double(value['priceAfter']),
      startDate: _string(value['startDate']),
      endDate: _string(value['endDate']),
      createdAt: _string(value['createdAt']),
      terms: _string(value['terms']),
      availabilityNote: _string(value['availabilityNote']),
      status: _string(value['status']),
      availabilityStatus: _string(value['availabilityStatus']),
      pauseReason: _string(value['pauseReason']),
      isFeatured: _bool(value['isFeatured']),
      popularity: _int(value['popularity']),
      imageId: _firstImageId(value),
      imageUrl: _firstImageUrl(value),
      shareUrl: _string(value['shareUrl']),
      deepLink: _string(value['deepLink']),
      nearestBranchId: _string(value['nearestBranchId']),
      distanceKm: _double(value['distanceKm']),
      navigationBranchId: _string(value['navigationBranchId']),
      navigationLatitude: _double(value['navigationLatitude']),
      navigationLongitude: _double(value['navigationLongitude']),
    );
  }

  final String id;
  final String title;
  final String? description;
  final String? scope;
  final PublicStoreSummary? store;
  final PublicBranchSummary? branch;
  final PublicCategorySummary? category;
  final PublicCategorySummary? subcategory;
  final String? discountType;
  final double? discountValue;
  final String? displayDiscountLabel;
  final double? priceBefore;
  final double? priceAfter;
  final String? startDate;
  final String? endDate;
  final String? createdAt;
  final String? terms;
  final String? availabilityNote;
  final String? status;
  final String? availabilityStatus;
  final String? pauseReason;
  final bool isFeatured;
  final int popularity;
  final String? imageId;
  final String? imageUrl;
  final String? shareUrl;
  final String? deepLink;
  final String? nearestBranchId;
  final double? distanceKm;
  final String? navigationBranchId;
  final double? navigationLatitude;
  final double? navigationLongitude;
}

class PublicStore {
  const PublicStore({
    required this.id,
    required this.nameAr,
    this.logoImageId,
    this.logoImageUrl,
    this.logoThumbnailUrl,
    this.coverImageId,
    this.coverImageUrl,
    this.coverCardImageUrl,
    this.category,
    this.cityId,
    this.areaId,
    this.address,
    this.isFeatured = false,
    this.activeOfferCount = 0,
    this.branchCount = 0,
    this.description,
    this.latitude,
    this.longitude,
    this.phone,
    this.whatsapp,
    this.instagramUrl,
    this.facebookUrl,
    this.openingHours,
    this.branches = const [],
    this.offers = const [],
    this.shareUrl,
  });

  factory PublicStore.fromJson(Object? json) {
    final value = _map(json);
    return PublicStore(
      id: _string(value['id']) ?? '',
      nameAr: _string(value['nameAr']) ?? '',
      logoImageId: _string(value['logoImageId']),
      logoImageUrl: _string(value['logoImageUrl']),
      logoThumbnailUrl: _string(value['logoThumbnailUrl']),
      coverImageId: _string(value['coverImageId']),
      coverImageUrl: _string(value['coverImageUrl']),
      coverCardImageUrl: _string(value['coverCardImageUrl']),
      category: value['category'] == null
          ? null
          : PublicCategorySummary.fromJson(value['category']),
      cityId: _string(value['cityId']),
      areaId: _string(value['areaId']),
      address: _string(value['address']),
      isFeatured: _bool(value['isFeatured']),
      activeOfferCount: _int(value['activeOfferCount']),
      branchCount: _int(value['branchCount']),
      description: _string(value['description']),
      latitude: _double(value['latitude']),
      longitude: _double(value['longitude']),
      phone: _string(value['phone']),
      whatsapp: _string(value['whatsapp']),
      instagramUrl: _string(value['instagramUrl']),
      facebookUrl: _string(value['facebookUrl']),
      shareUrl: _string(value['shareUrl']),
      openingHours: value['openingHours'],
      branches:
          _list(value['branches']).map(Branch.fromJson).toList(growable: false),
      offers: _list(value['offers'])
          .map(PublicOffer.fromJson)
          .toList(growable: false),
    );
  }

  final String id;
  final String nameAr;
  final String? shareUrl;
  final String? logoImageId;
  final String? logoImageUrl;
  final String? logoThumbnailUrl;
  final String? coverImageId;
  final String? coverImageUrl;
  final String? coverCardImageUrl;
  final PublicCategorySummary? category;
  final String? cityId;
  final String? areaId;
  final String? address;
  final bool isFeatured;
  final int activeOfferCount;
  final int branchCount;
  final String? description;
  final double? latitude;
  final double? longitude;
  final String? phone;
  final String? whatsapp;
  final String? instagramUrl;
  final String? facebookUrl;
  final Object? openingHours;
  final List<Branch> branches;
  final List<PublicOffer> offers;
}

class PublicStoreSummary {
  const PublicStoreSummary({
    required this.id,
    required this.nameAr,
    this.logoImageId,
    this.logoImageUrl,
    this.logoThumbnailUrl,
    this.coverImageId,
    this.coverImageUrl,
    this.coverCardImageUrl,
    this.category,
    this.cityId,
    this.areaId,
    this.address,
    this.matchedBranchId,
    this.matchedBranchName,
    this.matchedBranchAreaId,
    this.matchedBranchAreaName,
    this.matchedBranchAddress,
    this.nearestBranchId,
    this.nearestBranchName,
    this.nearestBranchAreaId,
    this.nearestBranchAreaName,
    this.nearestBranchAddress,
    this.distanceKm,
    this.isFeatured = false,
    this.activeOfferCount = 0,
    this.branchCount = 0,
    this.availabilityStatus,
  });

  factory PublicStoreSummary.fromJson(Object? json) {
    final value = _map(json);
    return PublicStoreSummary(
      id: _string(value['id']) ?? '',
      nameAr: _string(value['nameAr']) ?? '',
      logoImageId: _string(value['logoImageId']),
      logoImageUrl: _string(value['logoImageUrl']),
      logoThumbnailUrl: _string(value['logoThumbnailUrl']),
      coverImageId: _string(value['coverImageId']),
      coverImageUrl: _string(value['coverImageUrl']),
      coverCardImageUrl: _string(value['coverCardImageUrl']),
      category: value['category'] == null
          ? null
          : PublicCategorySummary.fromJson(value['category']),
      cityId: _string(value['cityId']),
      areaId: _string(value['areaId']),
      address: _string(value['address']),
      matchedBranchId: _string(value['matchedBranchId']),
      matchedBranchName: _string(value['matchedBranchName']),
      matchedBranchAreaId: _string(value['matchedBranchAreaId']),
      matchedBranchAreaName: _string(value['matchedBranchAreaName']),
      matchedBranchAddress: _string(value['matchedBranchAddress']),
      nearestBranchId: _string(value['nearestBranchId']),
      nearestBranchName: _string(value['nearestBranchName']),
      nearestBranchAreaId: _string(value['nearestBranchAreaId']),
      nearestBranchAreaName: _string(value['nearestBranchAreaName']),
      nearestBranchAddress: _string(value['nearestBranchAddress']),
      distanceKm: _double(value['distanceKm']),
      isFeatured: _bool(value['isFeatured']),
      activeOfferCount: _int(value['activeOfferCount']),
      branchCount: _nonNegativeInt(value['branchCount']),
      availabilityStatus: _string(value['availabilityStatus']),
    );
  }

  final String id;
  final String nameAr;
  final String? logoImageId;
  final String? logoImageUrl;
  final String? logoThumbnailUrl;
  final String? coverImageId;
  final String? coverImageUrl;
  final String? coverCardImageUrl;
  final PublicCategorySummary? category;
  final String? cityId;
  final String? areaId;
  final String? address;
  final String? matchedBranchId;
  final String? matchedBranchName;
  final String? matchedBranchAreaId;
  final String? matchedBranchAreaName;
  final String? matchedBranchAddress;
  final String? nearestBranchId;
  final String? nearestBranchName;
  final String? nearestBranchAreaId;
  final String? nearestBranchAreaName;
  final String? nearestBranchAddress;
  final double? distanceKm;
  final bool isFeatured;
  final int activeOfferCount;
  final int branchCount;
  final String? availabilityStatus;
}

class Category {
  const Category({
    required this.id,
    required this.nameAr,
    this.slug,
    this.icon,
    this.sortOrder = 0,
    this.isActive = false,
    this.activeOffersCount = 0,
  });

  factory Category.fromJson(Object? json) {
    final value = _map(json);
    return Category(
      id: _string(value['id']) ?? '',
      nameAr: _string(value['nameAr']) ?? '',
      slug: _string(value['slug']),
      icon: _string(value['icon']),
      sortOrder: _int(value['sortOrder']),
      isActive: _bool(value['isActive']),
      activeOffersCount: _int(value['activeOffersCount']),
    );
  }

  final String id;
  final String nameAr;
  final String? slug;
  final String? icon;
  final int sortOrder;
  final bool isActive;
  final int activeOffersCount;
}

class PublicCategorySummary {
  const PublicCategorySummary({
    required this.id,
    required this.nameAr,
    this.slug,
    this.icon,
  });

  factory PublicCategorySummary.fromJson(Object? json) {
    final value = _map(json);
    return PublicCategorySummary(
      id: _string(value['id']) ?? '',
      nameAr: _string(value['nameAr']) ?? '',
      slug: _string(value['slug']),
      icon: _string(value['icon']),
    );
  }

  final String id;
  final String nameAr;
  final String? slug;
  final String? icon;
}

class Branch {
  const Branch({
    required this.id,
    required this.name,
    this.cityId,
    this.areaId,
    this.address,
    this.latitude,
    this.longitude,
    this.phone,
    this.whatsapp,
    this.openingHours,
  });

  factory Branch.fromJson(Object? json) {
    final value = _map(json);
    return Branch(
      id: _string(value['id']) ?? '',
      name: _string(value['name']) ?? '',
      cityId: _string(value['cityId']),
      areaId: _string(value['areaId']),
      address: _string(value['address']),
      latitude: _double(value['latitude']),
      longitude: _double(value['longitude']),
      phone: _string(value['phone']),
      whatsapp: _string(value['whatsapp']),
      openingHours: value['openingHours'],
    );
  }

  final String id;
  final String name;
  final String? cityId;
  final String? areaId;
  final String? address;
  final double? latitude;
  final double? longitude;
  final String? phone;
  final String? whatsapp;
  final Object? openingHours;
}

class PublicBranchSummary {
  const PublicBranchSummary({
    required this.id,
    required this.name,
    this.cityId,
    this.areaId,
    this.address,
    this.latitude,
    this.longitude,
  });

  factory PublicBranchSummary.fromJson(Object? json) {
    final value = _map(json);
    return PublicBranchSummary(
      id: _string(value['id']) ?? '',
      name: _string(value['name']) ?? '',
      cityId: _string(value['cityId']),
      areaId: _string(value['areaId']),
      address: _string(value['address']),
      latitude: _double(value['latitude']),
      longitude: _double(value['longitude']),
    );
  }

  final String id;
  final String name;
  final String? cityId;
  final String? areaId;
  final String? address;
  final double? latitude;
  final double? longitude;
}

class Subcategory {
  const Subcategory({
    required this.id,
    required this.categoryId,
    required this.nameAr,
    this.slug,
    this.sortOrder = 0,
    this.isActive = false,
  });

  factory Subcategory.fromJson(Object? json) {
    final value = _map(json);
    return Subcategory(
      id: _string(value['id']) ?? '',
      categoryId: _string(value['categoryId']) ?? '',
      nameAr: _string(value['nameAr']) ?? '',
      slug: _string(value['slug']),
      sortOrder: _int(value['sortOrder']),
      isActive: _bool(value['isActive']),
    );
  }

  final String id;
  final String categoryId;
  final String nameAr;
  final String? slug;
  final int sortOrder;
  final bool isActive;
}

class PublicFacetOption {
  const PublicFacetOption({
    required this.id,
    required this.name,
    required this.count,
  });

  factory PublicFacetOption.fromJson(Object? json) {
    final value = _map(json);
    return PublicFacetOption(
      id: _string(value['id']) ?? '',
      name: _string(value['name']) ?? '',
      count: _int(value['count']),
    );
  }

  final String id;
  final String name;
  final int count;
}

class PublicFacets {
  const PublicFacets({
    this.categories = const [],
    this.areas = const [],
    this.categoriesTotal = 0,
    this.areasTotal = 0,
  });

  factory PublicFacets.fromJson(Object? json) {
    final value = _map(json);
    return PublicFacets(
      categories: _list(value['categories'])
          .map(PublicFacetOption.fromJson)
          .toList(growable: false),
      areas: _list(value['areas'])
          .map(PublicFacetOption.fromJson)
          .toList(growable: false),
      categoriesTotal: _int(value['categoriesTotal']),
      areasTotal: _int(value['areasTotal']),
    );
  }

  final List<PublicFacetOption> categories;
  final List<PublicFacetOption> areas;
  final int categoriesTotal;
  final int areasTotal;
}

class PublicNearbyCategoryFacets {
  const PublicNearbyCategoryFacets({this.categories = const []});

  factory PublicNearbyCategoryFacets.fromJson(Object? json) {
    final value = _map(json);
    return PublicNearbyCategoryFacets(
      categories: _list(value['categories'])
          .map(PublicFacetOption.fromJson)
          .toList(growable: false),
    );
  }

  final List<PublicFacetOption> categories;
}

class PageInfo {
  const PageInfo({
    this.page = 1,
    this.limit = 20,
    this.total = 0,
    this.totalPages = 0,
  });

  factory PageInfo.fromJson(Object? json) {
    final value = _map(json);
    return PageInfo(
      page: _int(value['page'], 1),
      limit: _int(value['limit'], 20),
      total: _int(value['total']),
      totalPages: _int(value['totalPages']),
    );
  }

  final int page;
  final int limit;
  final int total;
  final int totalPages;
}

class PaginatedResult<T> {
  const PaginatedResult({
    required this.items,
    required this.pagination,
    this.facets = const PublicFacets(),
  });

  factory PaginatedResult.fromJson(
    Object? json,
    T Function(Object? json) itemParser,
  ) {
    final value = _map(json);
    return PaginatedResult<T>(
      items: _list(value['items']).map(itemParser).toList(growable: false),
      pagination: PageInfo.fromJson(value['pagination']),
      facets: PublicFacets.fromJson(value['facets']),
    );
  }

  final List<T> items;
  final PageInfo pagination;
  final PublicFacets facets;
}
