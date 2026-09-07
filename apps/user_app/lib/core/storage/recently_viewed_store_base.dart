abstract class RecentlyViewedStore {
  Future<String?> readHistory();

  Future<void> writeHistory(String value);

  Future<void> clearHistory();
}
