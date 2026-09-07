import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import 'recently_viewed_store_base.dart';

RecentlyViewedStore createRecentlyViewedStore() => _SecureRecentlyViewedStore();

class _SecureRecentlyViewedStore implements RecentlyViewedStore {
  static const _storage = FlutterSecureStorage();
  static const _historyKey = 'affario.recentlyViewed.v1';

  @override
  Future<void> clearHistory() => _storage.delete(key: _historyKey);

  @override
  Future<String?> readHistory() => _storage.read(key: _historyKey);

  @override
  Future<void> writeHistory(String value) =>
      _storage.write(key: _historyKey, value: value);
}
