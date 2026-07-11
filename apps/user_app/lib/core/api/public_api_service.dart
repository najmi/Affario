import 'api_client.dart';
import 'public_api_models.dart';

class PublicApiService {
  PublicApiService({ApiClient? client}) : _client = client ?? ApiClient();

  final ApiClient _client;

  Future<ApiEnvelope<PublicHomeResponse>> fetchHome() {
    return _client.get(
      '/public/home',
      parser: PublicHomeResponse.fromJson,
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

  Future<ApiEnvelope<PaginatedResult<PublicStoreSummary>>> fetchStores({
    String? q,
    String? categoryId,
    String? cityId,
    String? areaId,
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

  Future<ApiEnvelope<List<Category>>> fetchCategories() {
    return _client.get(
      '/categories',
      parser: (json) => (json is List ? json : const <Object?>[])
          .map(Category.fromJson)
          .toList(growable: false),
    );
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
