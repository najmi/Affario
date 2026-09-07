import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import 'followed_stores_store_base.dart';

FollowedStoresStore createFollowedStoresStore() => _SecureFollowedStoresStore();

class _SecureFollowedStoresStore implements FollowedStoresStore {
  static const _storage = FlutterSecureStorage();
  static const _followedStoresKey = 'affario.followedStores.v1';

  @override
  Future<void> clearFollowedStores() =>
      _storage.delete(key: _followedStoresKey);

  @override
  Future<String?> readFollowedStores() =>
      _storage.read(key: _followedStoresKey);

  @override
  Future<void> writeFollowedStores(String value) =>
      _storage.write(key: _followedStoresKey, value: value);
}
