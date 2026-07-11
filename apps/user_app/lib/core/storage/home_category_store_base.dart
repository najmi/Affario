abstract class HomeCategoryStore {
  Future<String?> readSelectedCategoryKey();

  Future<void> writeSelectedCategoryKey(String key);

  Future<void> clearSelectedCategoryKey();
}
