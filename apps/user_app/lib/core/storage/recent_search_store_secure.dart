import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import 'recent_search_store_base.dart';

RecentSearchStore createRecentSearchStore() => _SecureRecentSearchStore();

class _SecureRecentSearchStore implements RecentSearchStore {
  static const _storage = FlutterSecureStorage();
  static const _key = 'affario.recentSearches.v1';

  @override
  Future<String?> readRecentSearches() => _storage.read(key: _key);

  @override
  Future<void> writeRecentSearches(String value) =>
      _storage.write(key: _key, value: value);
}
