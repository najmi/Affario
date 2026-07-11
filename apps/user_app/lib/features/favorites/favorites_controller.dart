import 'package:flutter/foundation.dart';

import '../../core/api/api_client.dart';
import '../../core/api/public_api_models.dart' as public_models;
import '../../core/api/public_browsing_adapters.dart';
import '../../core/api/user_favorites_api_service.dart';
import '../../core/mock_data/mock_models.dart';
import '../auth/auth_session.dart';

class FavoritesController extends ChangeNotifier {
  FavoritesController._({UserFavoritesApiService? api})
      : _api = api ?? UserFavoritesApiService() {
    AuthSession.instance.addListener(_handleAuthChanged);
  }

  static final FavoritesController instance = FavoritesController._();

  final UserFavoritesApiService _api;

  final Set<String> _offerIds = <String>{};
  final Set<String> _storeIds = <String>{};
  final Set<String> _categoryIds = <String>{};
  final Set<String> _busyKeys = <String>{};

  List<MockDeal> _offers = const [];
  List<MockStore> _stores = const [];
  List<public_models.Category> _categories = const [];
  bool _loading = false;
  String? _error;
  String? _loadedUserId;

  List<MockDeal> get offers => _offers;
  List<MockStore> get stores => _stores;
  List<public_models.Category> get categories => _categories;
  bool get loading => _loading;
  String? get error => _error;

  bool isOfferFavorite(String id) => _offerIds.contains(id);
  bool isStoreFavorite(String id) => _storeIds.contains(id);
  bool isCategoryFavorite(String id) => _categoryIds.contains(id);
  bool isBusy(String type, String id) => _busyKeys.contains('$type:$id');

  Future<void> ensureLoaded() async {
    final userId = AuthSession.instance.user?.id;
    if (!AuthSession.instance.isAuthenticated || userId == null) {
      _clearLocal(notify: false);
      return;
    }
    if (_loadedUserId == userId && !_loading) {
      return;
    }
    await load();
  }

  Future<void> load() async {
    await _loadFavorites(showLoading: true);
  }

  Future<void> _loadFavorites({required bool showLoading}) async {
    if (!AuthSession.instance.isAuthenticated) {
      _clearLocal();
      return;
    }
    if (showLoading) {
      _loading = true;
      _error = null;
      notifyListeners();
    }
    try {
      final token = await _accessToken();
      final responses = await _loadFavoriteResponses(token);
      final offers = responses.offers.data;
      final stores = responses.stores.data;
      final categories = responses.categories.data;
      _offers = offers.map(offerToMock).toList(growable: false);
      _stores = stores.map(storeSummaryToMock).toList(growable: false);
      _categories = categories;
      _offerIds
        ..clear()
        ..addAll(_offers.map((offer) => offer.id).where((id) => id.isNotEmpty));
      _storeIds
        ..clear()
        ..addAll(_stores.map((store) => store.id).where((id) => id.isNotEmpty));
      _categoryIds
        ..clear()
        ..addAll(
            categories.map((item) => item.id).where((id) => id.isNotEmpty));
      _loadedUserId = AuthSession.instance.user?.id;
      _loading = false;
      _error = null;
      notifyListeners();
    } catch (error) {
      _loading = false;
      _error = favoritesErrorMessage(error);
      notifyListeners();
    }
  }

  Future<
      ({
        ApiEnvelope<List<public_models.PublicOffer>> offers,
        ApiEnvelope<List<public_models.PublicStoreSummary>> stores,
        ApiEnvelope<List<public_models.Category>> categories,
      })> _loadFavoriteResponses(String token) async {
    try {
      return await _favoriteResponses(token);
    } on ApiException catch (error) {
      if (error.statusCode == 401 &&
          await AuthSession.instance.refreshForRequest()) {
        return _favoriteResponses(await _accessToken());
      }
      if (error.statusCode == 401) {
        await AuthSession.instance.clear();
      }
      rethrow;
    }
  }

  Future<
      ({
        ApiEnvelope<List<public_models.PublicOffer>> offers,
        ApiEnvelope<List<public_models.PublicStoreSummary>> stores,
        ApiEnvelope<List<public_models.Category>> categories,
      })> _favoriteResponses(String token) async {
    final results = await Future.wait<Object>([
      _api.getFavoriteOffers(token),
      _api.getFavoriteStores(token),
      _api.getFavoriteCategories(token),
    ]);
    return (
      offers: results[0] as ApiEnvelope<List<public_models.PublicOffer>>,
      stores: results[1] as ApiEnvelope<List<public_models.PublicStoreSummary>>,
      categories: results[2] as ApiEnvelope<List<public_models.Category>>,
    );
  }

  Future<bool> toggleOffer(String offerId) async {
    if (offerId.isEmpty) return false;
    final currentlyFavorite = isOfferFavorite(offerId);
    return _toggle(
      type: 'offer',
      id: offerId,
      addLocal: () => _offerIds.add(offerId),
      removeLocal: () => _offerIds.remove(offerId),
      request: (token) => currentlyFavorite
          ? _api.removeFavoriteOffer(token, offerId)
          : _api.addFavoriteOffer(token, offerId),
      successMessage: currentlyFavorite
          ? '\u062a\u0645\u062a \u0627\u0644\u0625\u0632\u0627\u0644\u0629 \u0645\u0646 \u0627\u0644\u0645\u0641\u0636\u0644\u0629'
          : '\u062a\u0645 \u0627\u0644\u062d\u0641\u0638 \u0641\u064a \u0627\u0644\u0645\u0641\u0636\u0644\u0629',
    );
  }

  Future<bool> toggleStore(String storeId) async {
    if (storeId.isEmpty) return false;
    final currentlyFavorite = isStoreFavorite(storeId);
    return _toggle(
      type: 'store',
      id: storeId,
      addLocal: () => _storeIds.add(storeId),
      removeLocal: () => _storeIds.remove(storeId),
      request: (token) => currentlyFavorite
          ? _api.removeFavoriteStore(token, storeId)
          : _api.addFavoriteStore(token, storeId),
      successMessage: currentlyFavorite
          ? '\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0644\u0645\u062a\u062c\u0631'
          : '\u062a\u0645\u062a \u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0644\u0645\u062a\u062c\u0631',
    );
  }

  Future<bool> toggleCategory(String categoryId) async {
    if (categoryId.isEmpty) return false;
    final currentlyFavorite = isCategoryFavorite(categoryId);
    return _toggle(
      type: 'category',
      id: categoryId,
      addLocal: () => _categoryIds.add(categoryId),
      removeLocal: () => _categoryIds.remove(categoryId),
      request: (token) => currentlyFavorite
          ? _api.removeFavoriteCategory(token, categoryId)
          : _api.addFavoriteCategory(token, categoryId),
      successMessage: currentlyFavorite
          ? '\u062a\u0645\u062a \u0627\u0644\u0625\u0632\u0627\u0644\u0629 \u0645\u0646 \u0627\u0644\u0645\u0641\u0636\u0644\u0629'
          : '\u062a\u0645 \u0627\u0644\u062d\u0641\u0638 \u0641\u064a \u0627\u0644\u0645\u0641\u0636\u0644\u0629',
    );
  }

  Future<bool> _toggle({
    required String type,
    required String id,
    required VoidCallback addLocal,
    required VoidCallback removeLocal,
    required Future<Object?> Function(String token) request,
    required String successMessage,
  }) async {
    final key = '$type:$id';
    if (_busyKeys.contains(key)) return false;
    final previousOffers = _offers;
    final previousStores = _stores;
    final previousCategories = _categories;
    final wasFavorite = type == 'offer'
        ? isOfferFavorite(id)
        : type == 'store'
            ? isStoreFavorite(id)
            : isCategoryFavorite(id);

    _busyKeys.add(key);
    wasFavorite ? removeLocal() : addLocal();
    if (wasFavorite) {
      _removeVisibleFavorite(type, id);
    }
    _error = null;
    notifyListeners();

    try {
      final token = await _accessToken();
      await _withRefresh(request, token);
      _busyKeys.remove(key);
      _error = successMessage;
      notifyListeners();
      await _loadFavorites(showLoading: false);
      return true;
    } catch (error) {
      wasFavorite ? addLocal() : removeLocal();
      _offers = previousOffers;
      _stores = previousStores;
      _categories = previousCategories;
      _busyKeys.remove(key);
      _error = favoritesErrorMessage(error);
      notifyListeners();
      return false;
    }
  }

  void _removeVisibleFavorite(String type, String id) {
    if (type == 'offer') {
      _offers =
          _offers.where((offer) => offer.id != id).toList(growable: false);
      return;
    }
    if (type == 'store') {
      _stores =
          _stores.where((store) => store.id != id).toList(growable: false);
      return;
    }
    _categories = _categories
        .where((category) => category.id != id)
        .toList(growable: false);
  }

  Future<String> _accessToken() async {
    final token = await AuthSession.instance.accessTokenForRequest();
    if (token == null || token.isEmpty) {
      throw const ApiException(
        message: 'Authentication required',
        statusCode: 401,
      );
    }
    return token;
  }

  Future<T> _withRefresh<T>(
    Future<T> Function(String token) request,
    String token,
  ) async {
    try {
      return await request(token);
    } on ApiException catch (error) {
      if (error.statusCode == 401 &&
          await AuthSession.instance.refreshForRequest()) {
        final refreshedToken = await _accessToken();
        return request(refreshedToken);
      }
      if (error.statusCode == 401) {
        await AuthSession.instance.clear();
      }
      rethrow;
    }
  }

  void _handleAuthChanged() {
    final session = AuthSession.instance;
    if (!session.isAuthenticated) {
      _clearLocal();
      return;
    }
    final userId = session.user?.id;
    if (userId != null && userId != _loadedUserId && !_loading) {
      load();
    }
  }

  void _clearLocal({bool notify = true}) {
    _offerIds.clear();
    _storeIds.clear();
    _categoryIds.clear();
    _busyKeys.clear();
    _offers = const [];
    _stores = const [];
    _categories = const [];
    _loading = false;
    _error = null;
    _loadedUserId = null;
    if (notify) notifyListeners();
  }
}

String favoritesErrorMessage([Object? error]) {
  if (error is ApiException) {
    if (error.code == 'NETWORK_ERROR' || error.code == 'TIMEOUT') {
      return '\u062a\u0639\u0630\u0631 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0628\u0627\u0644\u062e\u0627\u062f\u0645 \u062d\u0627\u0644\u064a\u0627\u064b';
    }
    if (error.statusCode == 401) {
      return '\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u062c\u0644\u0633\u0629. \u0633\u062c\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649';
    }
  }
  return '\u062d\u062f\u062b \u062e\u0637\u0623 \u063a\u064a\u0631 \u0645\u062a\u0648\u0642\u0639. \u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649';
}
