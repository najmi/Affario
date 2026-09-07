import 'recent_search_store_base.dart';

RecentSearchStore createRecentSearchStore() => _MemoryRecentSearchStore();

class _MemoryRecentSearchStore implements RecentSearchStore {
  static String? _value;

  @override
  Future<String?> readRecentSearches() async => _value;

  @override
  Future<void> writeRecentSearches(String value) async {
    _value = value;
  }
}
