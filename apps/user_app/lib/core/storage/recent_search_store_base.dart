abstract class RecentSearchStore {
  Future<String?> readRecentSearches();

  Future<void> writeRecentSearches(String value);
}
