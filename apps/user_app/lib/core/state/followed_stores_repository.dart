import 'dart:convert';

import 'package:flutter/foundation.dart';

import '../mock_data/mock_models.dart';
import '../storage/followed_stores_store.dart';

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

class FollowedStoresRepository extends ChangeNotifier {
  FollowedStoresRepository({FollowedStoresStore? store})
      : _store = store ?? createFollowedStoresStore();

  static final FollowedStoresRepository instance = FollowedStoresRepository();
  static const maxItems = 100;

  final FollowedStoresStore _store;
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
  }

  Future<void> unfollow(String storeId) async {
    await load();
    _stores = _stores.where((store) => store.id != storeId).toList(
          growable: false,
        );
    notifyListeners();
    await _persist();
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
