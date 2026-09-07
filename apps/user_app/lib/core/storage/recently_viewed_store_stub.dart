import 'recently_viewed_store_base.dart';

RecentlyViewedStore createRecentlyViewedStore() => _MemoryRecentlyViewedStore();

class _MemoryRecentlyViewedStore implements RecentlyViewedStore {
  static String? _history;

  @override
  Future<void> clearHistory() async {
    _history = null;
  }

  @override
  Future<String?> readHistory() async => _history;

  @override
  Future<void> writeHistory(String value) async {
    _history = value;
  }
}
