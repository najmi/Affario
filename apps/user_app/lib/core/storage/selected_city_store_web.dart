// ignore_for_file: avoid_web_libraries_in_flutter, deprecated_member_use

import 'dart:html' as html;

import 'selected_city_store_base.dart';

SelectedCityStore createSelectedCityStore() => _WebSelectedCityStore();

class _WebSelectedCityStore implements SelectedCityStore {
  static const _selectedCityKey = 'Affario.location.selectedCity';

  @override
  Future<void> clearSelectedCity() async {
    html.window.localStorage.remove(_selectedCityKey);
  }

  @override
  Future<String?> readSelectedCity() async {
    final value = html.window.localStorage[_selectedCityKey]?.trim();
    return value == null || value.isEmpty ? null : value;
  }

  @override
  Future<void> writeSelectedCity(String city) async {
    final value = city.trim();
    if (value.isEmpty) {
      await clearSelectedCity();
      return;
    }
    html.window.localStorage[_selectedCityKey] = value;
  }
}
