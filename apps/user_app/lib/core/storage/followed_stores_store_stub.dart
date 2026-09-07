import 'followed_stores_store_base.dart';

FollowedStoresStore createFollowedStoresStore() => _MemoryFollowedStoresStore();

class _MemoryFollowedStoresStore implements FollowedStoresStore {
  static String? _followedStores;

  @override
  Future<void> clearFollowedStores() async {
    _followedStores = null;
  }

  @override
  Future<String?> readFollowedStores() async => _followedStores;

  @override
  Future<void> writeFollowedStores(String value) async {
    _followedStores = value;
  }
}
