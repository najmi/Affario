import 'home_category_store_base.dart';

HomeCategoryStore createHomeCategoryStore() => _StubHomeCategoryStore();

class _StubHomeCategoryStore implements HomeCategoryStore {
  @override
  Future<void> clearSelectedCategoryKey() async {}

  @override
  Future<String?> readSelectedCategoryKey() async => null;

  @override
  Future<void> writeSelectedCategoryKey(String key) async {}
}
