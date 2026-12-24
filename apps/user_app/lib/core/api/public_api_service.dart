import 'api_client.dart';
import 'public_api_models.dart';

class PublicApiService {
  PublicApiService({ApiClient? client}) : _client = client ?? ApiClient();

  final ApiClient _client;

  Future<ApiEnvelope<PublicHomeResponse>> fetchHome(
      {String? cityId, String? areaId}) {
    return _client.get(
      '/public/home',
      queryParameters: {'cityId': cityId, 'areaId': areaId},
      parser: PublicHomeResponse.fromJson,
    );
  }

  Future<ApiEnvelope<PublicLocationCatalog>> fetchLocations() {
    return _client.get('/public/locations',
        parser: PublicLocationCatalog.fromJson);
  }

  Future<ApiEnvelope<PublicNearbyCategoryFacets>> fetchNearbyCategoryFacets({
    required double lat,
    required double lng,
  }) {
    return _client.get(
      '/public/nearby-category-facets',
      queryParameters: {'lat': lat, 'lng': lng},
      parser: PublicNearbyCategoryFacets.fromJson,
    );
  }

  Future<ApiEnvelope<PublicSearchCategoryAvailabilityResponse>>
      fetchSearchCategoryAvailability({
    String? cityId,
    String? areaId,
    double? lat,
    double? lng,
    String? q,
    String? categoryId,
    int? minDiscount,
  }) {
    return _client.get(
      '/public/search/category-availability',
      queryParameters: {
        'cityId': cityId,
        'areaId': areaId,
        'lat': lat,
        'lng': lng,
        'q': _safeSearchText(q),
        'categoryId': categoryId,
        'minDiscount': minDiscount,
      },
      parser: PublicSearchCategoryAvailabilityResponse.fromJson,
    );
  }

  Future<ApiEnvelope<PaginatedResult<PublicOffer>>> fetchOffers({
    String? q,
    String? categoryId,
    String? subcategoryId,
    String? storeId,
    String? cityId,
    String? areaId,
    String? branchId,
    int? minDiscount,
    bool? createdToday,
    bool? endingToday,
    DateTime? dayStartUtc,
    DateTime? dayEndUtc,
    double? lat,
    double? lng,
    bool? nearby,
    int? page,
    int? limit,
    String? sort,
  }) {
    _guardUnsupportedSubcategoryFilter(subcategoryId);
    final searchText = _safeSearchText(q);

    return _client.get(
      '/public/offers',
      queryParameters: {
        'q': searchText,
        'categoryId': categoryId,
        'storeId': storeId,
        'cityId': cityId,
        'areaId': areaId,
        'branchId': branchId,
        'minDiscount': minDiscount,
        if (createdToday != null) 'createdToday': createdToday,
        if (endingToday != null) 'endingToday': endingToday,
        if ((createdToday == true || endingToday == true) &&
            dayStartUtc != null)
          'dayStartUtc': dayStartUtc.toUtc().toIso8601String(),
        if ((createdToday == true || endingToday == true) && dayEndUtc != null)
          'dayEndUtc': dayEndUtc.toUtc().toIso8601String(),
        'lat': lat,
        'lng': lng,
        if (nearby == true) 'nearby': true,
        'page': page,
        'limit': limit,
        'sort': sort,
      },
      parser: (json) => PaginatedResult.fromJson(json, PublicOffer.fromJson),
    );
  }

  Future<ApiEnvelope<PublicOffer>> fetchOfferDetail(String id) {
    return _client.get(
      '/public/offers/${Uri.encodeComponent(id)}',
      parser: PublicOffer.fromJson,
    );
  }

  Future<void> recordOfferDetailsOpen(String id) async {
    await _client.post(
      '/public/engagement/offers/${Uri.encodeComponent(id)}/details-open',
      parser: (_) => null,
    );
  }

  Future<void> recordOfferImpression(String id) async {
    await _client.post(
      '/public/engagement/offers/${Uri.encodeComponent(id)}/impression',
      parser: (_) => null,
    );
  }

  Future<void> recordOfferDirectionsClick(String id) async {
    await _client.post(
      '/public/engagement/offers/${Uri.encodeComponent(id)}/directions-click',
      parser: (_) => null,
    );
  }

  Future<ApiEnvelope<PaginatedResult<PublicStoreSummary>>> fetchStores({
    String? q,
    String? categoryId,
    String? cityId,
    String? areaId,
    int? hasOfferMinDiscount,
    bool? hasActiveOffers,
    bool? featured,
    double? lat,
    double? lng,
    int? page,
    int? limit,
  }) {
    final searchText = _safeSearchText(q);

    return _client.get(
      '/public/stores',
      queryParameters: {
        'q': searchText,
        'categoryId': categoryId,
        'cityId': cityId,
        'areaId': areaId,
        'hasOfferMinDiscount': hasOfferMinDiscount,
        'hasActiveOffers': hasActiveOffers,
        'featured': featured,
        'lat': lat,
        'lng': lng,
        'page': page,
        'limit': limit,
      },
      parser: (json) =>
          PaginatedResult.fromJson(json, PublicStoreSummary.fromJson),
    );
  }

  Future<ApiEnvelope<PublicStore>> fetchStoreDetail(String id) {
    return _client.get(
      '/public/stores/${Uri.encodeComponent(id)}',
      parser: PublicStore.fromJson,
    );
  }

  Future<void> recordStoreDetailsOpen(String id) async {
    await _client.post(
      '/public/engagement/stores/${Uri.encodeComponent(id)}/details-open',
      parser: (_) => null,
    );
  }

  Future<void> recordStoreDirectionsClick(String id) async {
    await _client.post(
      '/public/engagement/stores/${Uri.encodeComponent(id)}/directions-click',
      parser: (_) => null,
    );
  }

  /// Sends a customer's report about an offer to the Affario team.
  Future<void> reportOffer(
    String offerId, {
    required String reason,
    String? notes,
  }) async {
    await _client.post(
      '/public/offers/${Uri.encodeComponent(offerId)}/reports',
      body: {
        'reason': reason,
        if (notes != null && notes.trim().isNotEmpty) 'notes': notes.trim(),
      },
      parser: (_) => null,
    );
  }

  /// [channel] is `WHATSAPP`, `CALL` or `SHARE`.
  Future<void> recordOfferContactClick(String id, String channel) async {
    await _client.post(
      '/public/engagement/offers/${Uri.encodeComponent(id)}/contact-click',
      body: {'channel': channel},
      parser: (_) => null,
    );
  }

  Future<void> recordStoreContactClick(String id, String channel) async {
    await _client.post(
      '/public/engagement/stores/${Uri.encodeComponent(id)}/contact-click',
      body: {'channel': channel},
      parser: (_) => null,
    );
  }

  Future<void> recordSearchZeroResult({
    required String query,
    required String scope,
  }) async {
    await _client.post(
      '/public/engagement/search-zero-result',
      body: {'query': query, 'scope': scope},
      parser: (_) => null,
    );
  }

  Future<ApiEnvelope<List<Category>>> fetchCategories() {
    return _client.get(
      '/categories',
      parser: (json) => (json is List ? json : const <Object?>[])
          .map(Category.fromJson)
          .toList(growable: false),
    );
  }

  Future<ApiEnvelope<StoreSuggestionResult>> submitStoreSuggestion(
      Map<String, Object?> payload) {
    return _client.post('/store-suggestions',
        body: payload, parser: StoreSuggestionResult.fromJson);
  }

  Future<ApiEnvelope<List<Subcategory>>> fetchSubcategories(
    String categoryId,
  ) {
    return _client.get(
      '/categories/${Uri.encodeComponent(categoryId)}/subcategories',
      parser: (json) => (json is List ? json : const <Object?>[])
          .map(Subcategory.fromJson)
          .toList(growable: false),
    );
  }

  void close() => _client.close();

  void _guardUnsupportedSubcategoryFilter(String? subcategoryId) {
    if (subcategoryId == null || subcategoryId.isEmpty) {
      return;
    }

    // TODO: Enable this only after backend public offers supports
    // subcategoryId. Current backend validation rejects subcategoryId on
    // /public/offers, so the value is intentionally not sent yet.
  }

  String? _safeSearchText(String? value) {
    final trimmed = value?.trim();
    if (trimmed == null || trimmed.isEmpty) {
      return null;
    }
    if (trimmed.contains('%') || trimmed.contains('٪')) {
      return trimmed;
    }
    if (RegExp(r'\d').hasMatch(trimmed) && trimmed.length >= 2) {
      return trimmed;
    }
    if (trimmed.length < 2) return null;
    return trimmed;
  }
}
