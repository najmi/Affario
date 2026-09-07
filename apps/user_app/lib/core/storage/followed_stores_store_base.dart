abstract class FollowedStoresStore {
  Future<String?> readFollowedStores();

  Future<void> writeFollowedStores(String value);

  Future<void> clearFollowedStores();
}
