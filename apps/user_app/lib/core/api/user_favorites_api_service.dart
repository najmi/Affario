import 'api_client.dart';
import 'public_api_models.dart';

class UserFavoritesApiService {
  UserFavoritesApiService({ApiClient? client})
      : _client = client ?? ApiClient();

  final ApiClient _client;

  Future<ApiEnvelope<List<PublicOffer>>> getFavoriteOffers(String accessToken) {
    return _client.get(
      '/users/me/favorites/offers',
      headers: _authHeaders(accessToken),
      parser: (json) => _favoriteItems(json, 'offer', PublicOffer.fromJson),
    );
  }

  Future<ApiEnvelope<Map<String, Object?>>> addFavoriteOffer(
    String accessToken,
    String offerId,
  ) {
    return _client.post(
      '/users/me/favorites/offers/$offerId',
      headers: _authHeaders(accessToken),
      parser: _map,
    );
  }

  Future<ApiEnvelope<Map<String, Object?>>> removeFavoriteOffer(
    String accessToken,
    String offerId,
  ) {
    return _client.delete(
      '/users/me/favorites/offers/$offerId',
      headers: _authHeaders(accessToken),
      parser: _map,
    );
  }

  Future<ApiEnvelope<List<PublicStoreSummary>>> getFavoriteStores(
    String accessToken,
  ) {
    return _client.get(
      '/users/me/favorites/stores',
      headers: _authHeaders(accessToken),
      parser: (json) =>
          _favoriteItems(json, 'store', PublicStoreSummary.fromJson),
    );
  }

  Future<ApiEnvelope<Map<String, Object?>>> addFavoriteStore(
    String accessToken,
    String storeId,
  ) {
    return _client.post(
      '/users/me/favorites/stores/$storeId',
      headers: _authHeaders(accessToken),
      parser: _map,
    );
  }

  Future<ApiEnvelope<Map<String, Object?>>> removeFavoriteStore(
    String accessToken,
    String storeId,
  ) {
    return _client.delete(
      '/users/me/favorites/stores/$storeId',
      headers: _authHeaders(accessToken),
      parser: _map,
    );
  }

  Future<ApiEnvelope<List<Category>>> getFavoriteCategories(
      String accessToken) {
    return _client.get(
      '/users/me/favorites/categories',
      headers: _authHeaders(accessToken),
      parser: (json) => _favoriteItems(json, 'category', Category.fromJson),
    );
  }

  Future<ApiEnvelope<Map<String, Object?>>> addFavoriteCategory(
    String accessToken,
    String categoryId,
  ) {
    return _client.post(
      '/users/me/favorites/categories/$categoryId',
      headers: _authHeaders(accessToken),
      parser: _map,
    );
  }

  Future<ApiEnvelope<Map<String, Object?>>> removeFavoriteCategory(
    String accessToken,
    String categoryId,
  ) {
    return _client.delete(
      '/users/me/favorites/categories/$categoryId',
      headers: _authHeaders(accessToken),
      parser: _map,
    );
  }

  void close() => _client.close();

  Map<String, String> _authHeaders(String accessToken) => {
        'Authorization': 'Bearer $accessToken',
      };
}

List<T> _favoriteItems<T>(
  Object? json,
  String nestedKey,
  T Function(Object? json) parser,
) {
  final value = _map(json);
  final rawItems = json is List
      ? json.cast<Object?>()
      : _list(value['items'] ?? value['data'] ?? value[nestedKey]);
  return rawItems.map((item) {
    final itemMap = _map(item);
    return parser(_nestedFavoriteItem(itemMap, nestedKey));
  }).toList(growable: false);
}

Object? _nestedFavoriteItem(Map<String, Object?> item, String nestedKey) {
  return item[nestedKey] ??
      (nestedKey == 'offer' ? item['deal'] : null) ??
      (nestedKey == 'store' ? item['merchantStore'] : null) ??
      item;
}

Map<String, Object?> _map(Object? value) {
  if (value is! Map) {
    return const <String, Object?>{};
  }
  return value.map((key, item) => MapEntry(key.toString(), item));
}

List<Object?> _list(Object? value) =>
    value is List ? value.cast<Object?>() : const <Object?>[];
