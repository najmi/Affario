// ignore_for_file: avoid_web_libraries_in_flutter, deprecated_member_use

import 'dart:html' as html;

import 'home_category_store_base.dart';

HomeCategoryStore createHomeCategoryStore() => _WebHomeCategoryStore();

class _WebHomeCategoryStore implements HomeCategoryStore {
  static const _selectedCategoryKey = 'affario.home.selectedCategoryKey';

  @override
  Future<void> clearSelectedCategoryKey() async {
    html.window.localStorage.remove(_selectedCategoryKey);
  }

  @override
  Future<String?> readSelectedCategoryKey() async {
    final value = html.window.localStorage[_selectedCategoryKey]?.trim();
    return value == null || value.isEmpty ? null : value;
  }

  @override
  Future<void> writeSelectedCategoryKey(String key) async {
    final value = key.trim();
    if (value.isEmpty || value == 'all') {
      await clearSelectedCategoryKey();
      return;
    }
    html.window.localStorage[_selectedCategoryKey] = value;
  }
}
