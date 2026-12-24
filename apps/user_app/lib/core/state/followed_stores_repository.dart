import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';

import '../mock_data/mock_models.dart';
import '../storage/followed_stores_store.dart';
import '../../features/auth/auth_session.dart';
import '../api/user_favorites_api_service.dart';

class FollowedStore {
  const FollowedStore({
    required this.id,
    required this.name,
    required this.imageUrl,
    required this.category,
    required this.followedAt,
  });

  final String id;
  final String name;
  final String? imageUrl;
  final String? category;
  final DateTime followedAt;

  factory FollowedStore.fromJson(Map<String, Object?> value) => FollowedStore(
        id: value['id'] as String? ?? '',
        name: value['name'] as String? ?? '',
        imageUrl: value['imageUrl'] as String?,
        category: value['category'] as String?,
        followedAt: DateTime.tryParse(value['followedAt'] as String? ?? '') ??
            DateTime.fromMillisecondsSinceEpoch(0),
      );

  Map<String, Object?> toJson() => {
        'id': id,
        'name': name,
        'imageUrl': imageUrl,
        'category': category,
        'followedAt': followedAt.toUtc().toIso8601String(),
      };

  MockStore toStoreSnapshot() => MockStore(
        id: id,
        name: name,
        category: category ?? 'غير متوفر',
        area: 'الموقع غير محدد',
        branches: 0,
        hasActiveDeals: false,
        logoImageUrl: imageUrl,
        coverImageUrl: imageUrl,
      );
}

/// Saves a follow on the server so the person gets alerts for the store's new
/// offers. Called only after the follow is saved on the phone.
typedef FollowServerSync = Future<void> Function(String storeId, bool follow);

class FollowedStoresRepository extends ChangeNotifier {
  FollowedStoresRepository({
    FollowedStoresStore? store,
    FollowServerSync? serverSync,
  })  : _store = store ?? createFollowedStoresStore(),
        _serverSync = serverSync ?? _syncWithSignedInAccount;

  static final FollowedStoresRepository instance = FollowedStoresRepository();
  static const maxItems = 100;

  final FollowedStoresStore _store;
  final FollowServerSync _serverSync;
  List<FollowedStore> _stores = const [];
  bool _loaded = false;

  List<FollowedStore> get followedStores => List.unmodifiable(_stores);

  bool isFollowed(String storeId) =>
      _stores.any((store) => store.id == storeId);

  Future<void> load() async {
    if (_loaded) return;
    _stores = _decode(await _store.readFollowedStores());
    _loaded = true;
    notifyListeners();
  }

  Future<void> follow(MockStore store) async {
    await load();
    final followedStore = FollowedStore(
      id: store.id,
      name: store.name,
      imageUrl: store.logoThumbnailUrl ??
          store.logoImageUrl ??
          store.coverCardImageUrl ??
          store.coverImageUrl,
      category: store.category,
      followedAt: DateTime.now(),
    );
    _stores = [
      followedStore,
      ..._stores.where((existing) => existing.id != store.id),
    ].take(maxItems).toList(growable: false);
    notifyListeners();
    await _persist();
    unawaited(_syncSafely(store.id, true));
  }

  Future<void> unfollow(String storeId) async {
    await load();
    _stores = _stores.where((store) => store.id != storeId).toList(
          growable: false,
        );
    notifyListeners();
    await _persist();
    unawaited(_syncSafely(storeId, false));
  }

  /// Sends every store followed on this phone to the signed-in account.
  Future<void> syncAllToServer() async {
    await load();
    for (final store in _stores) {
      await _syncSafely(store.id, true);
    }
  }

  Future<void> _syncSafely(String storeId, bool follow) async {
    try {
      await _serverSync(storeId, follow);
    } catch (_) {
      // The follow is already saved on the phone; alerts are a bonus.
    }
  }

  static Future<void> _syncWithSignedInAccount(
    String storeId,
    bool follow,
  ) async {
    final session = AuthSession.instance;
    if (!session.isAuthenticated) return;
    final token = await session.accessTokenForRequest();
    if (token == null || token.isEmpty) return;
    final api = UserFavoritesApiService();
    if (follow) {
      await api.addFavoriteStore(token, storeId);
    } else {
      await api.removeFavoriteStore(token, storeId);
    }
  }

  Future<void> _persist() => _store.writeFollowedStores(
        jsonEncode(_stores.map((store) => store.toJson()).toList()),
      );

  List<FollowedStore> _decode(String? raw) {
    if (raw == null || raw.isEmpty) return const [];
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! List) return const [];
      return decoded
          .whereType<Map<String, dynamic>>()
          .map((value) => FollowedStore.fromJson(
                value.map<String, Object?>((key, item) => MapEntry(key, item)),
              ))
          .where((store) => store.id.isNotEmpty && store.name.isNotEmpty)
          .toList(growable: false);
    } catch (_) {
      return const [];
    }
  }
}
