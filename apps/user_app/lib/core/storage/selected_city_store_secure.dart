import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'dart:convert';

import 'selected_city_store_base.dart';

SelectedCityStore createSelectedCityStore() => _SecureSelectedCityStore();

class _SecureSelectedCityStore implements SelectedCityStore {
  static const _storage = FlutterSecureStorage();
  static const _selectedCityKey = 'Affario.location.selectedCity';
  static const _selectedLocationKey = 'Affario.location.preference.v1';

  @override
  Future<void> clearSelectedCity() async {
    await _storage.delete(key: _selectedCityKey);
  }

  @override
  Future<String?> readSelectedCity() async {
    final value = await _storage.read(key: _selectedCityKey);
    final trimmed = value?.trim();
    return trimmed == null || trimmed.isEmpty ? null : trimmed;
  }

  @override
  Future<void> writeSelectedCity(String city) async {
    final value = city.trim();
    if (value.isEmpty) {
      await clearSelectedCity();
      return;
    }
    await _storage.write(key: _selectedCityKey, value: value);
  }

  @override
  Future<SelectedLocationPreference?> readSelectedLocation() async {
    try {
      final raw = await _storage.read(key: _selectedLocationKey);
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
    await _storage.write(
        key: _selectedLocationKey,
        value: jsonEncode({
          'cityId': preference.cityId,
          'cityLabel': preference.cityLabel,
          'areaId': preference.areaId,
          'areaLabel': preference.areaLabel,
          'areaParentCityId': preference.areaParentCityId,
        }));
  }
}
