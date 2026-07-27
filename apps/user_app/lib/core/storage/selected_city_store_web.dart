// ignore_for_file: avoid_web_libraries_in_flutter, deprecated_member_use

import 'dart:html' as html;
import 'dart:convert';

import 'selected_city_store_base.dart';

SelectedCityStore createSelectedCityStore() => _WebSelectedCityStore();

class _WebSelectedCityStore implements SelectedCityStore {
  static const _selectedCityKey = 'Affario.location.selectedCity';
  static const _selectedLocationKey = 'Affario.location.preference.v1';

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

  @override
  Future<SelectedLocationPreference?> readSelectedLocation() async {
    try {
      final raw = html.window.localStorage[_selectedLocationKey];
      if (raw == null) return null;
      final value = jsonDecode(raw) as Map<String, dynamic>;
      return SelectedLocationPreference(
        cityId: value['cityId'] as String?,
        cityLabel: value['cityLabel'] as String?,
        areaId: value['areaId'] as String?,
        areaLabel: value['areaLabel'] as String?,
        areaParentCityId: value['areaParentCityId'] as String?,
      );
    } catch (_) {
      return null;
    }
  }

  @override
  Future<void> writeSelectedLocation(
      SelectedLocationPreference preference) async {
    html.window.localStorage[_selectedLocationKey] = jsonEncode({
      'cityId': preference.cityId,
      'cityLabel': preference.cityLabel,
      'areaId': preference.areaId,
      'areaLabel': preference.areaLabel,
      'areaParentCityId': preference.areaParentCityId,
    });
  }
}
