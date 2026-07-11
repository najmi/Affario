import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import 'selected_city_store_base.dart';

SelectedCityStore createSelectedCityStore() => _SecureSelectedCityStore();

class _SecureSelectedCityStore implements SelectedCityStore {
  static const _storage = FlutterSecureStorage();
  static const _selectedCityKey = 'Affario.location.selectedCity';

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
}
