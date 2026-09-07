import 'package:flutter/foundation.dart';

import '../constants/app_strings.dart';
import '../api/public_api_models.dart';
import '../api/public_api_service.dart';
import '../storage/selected_city_store.dart';

class SelectedCityState extends ChangeNotifier {
  SelectedCityState._({SelectedCityStore? store})
      : _store = store ?? createSelectedCityStore();

  static final SelectedCityState instance = SelectedCityState._();
  final SelectedCityStore _store;

  static const pilotCities = [
    AppStrings.defaultCity,
    'بنغازي',
    'مصراتة',
    'الزاوية',
    'سبها',
    'زليتن',
    'الخمس',
    'البيضاء',
    'طبرق',
    'درنة',
    'أخرى',
  ];

  String _city = AppStrings.defaultCity;
  String? _area;
  String? _cityId;
  String? _areaId;
  String? _areaCityId;
  List<PublicCity> _cities = const [];
  Future<void>? _restoreLoad;
  Future<void>? _catalogLoad;
  SelectedLocationPreference? _restoredPreference;

  String get city => _city;
  String? get area => _area;
  String? get cityId => _cityId;
  String? get areaId => _areaId;
  String? get areaCityId => _areaCityId;
  List<PublicCity> get cities => _cities;
  String get cityKey => _cityId ?? _city;
  String? get areaKey => _areaId ?? _area;
  String get locationLabel =>
      '$_city / ${_area ?? '\u0643\u0644 \u0627\u0644\u0645\u0646\u0627\u0637\u0642'}';

  Future<void> restore() => _restoreLoad ??= _restore();

  Future<void> _restore() async {
    final preference = await _store.readSelectedLocation();
    _restoredPreference = preference;
    _city =
        _fallbackCity(preference?.cityLabel ?? await _store.readSelectedCity());
    _cityId = null;
    _area = null;
    _areaId = null;
    _areaCityId = null;
    notifyListeners();
  }

  Future<void> loadCatalog() {
    if (_cities.isNotEmpty) return Future<void>.value();
    return _catalogLoad ??= _loadCatalog();
  }

  Future<void> _loadCatalog() async {
    try {
      try {
        await restore();
      } catch (_) {
        // Keep the default city path available if persisted storage fails.
      }
      final response = await PublicApiService().fetchLocations();
      _cities = response.data.cities;
      _resolveCatalogSelection();
    } catch (_) {
      _catalogLoad = null;
      rethrow;
    }
  }

  void setCity(String city, {String? id}) {
    final catalogCity = _catalogCity(id: id, name: city);
    if (_cities.isNotEmpty && catalogCity == null) return;
    final nextCity = catalogCity?.name ?? _fallbackCity(city);
    final nextCityId = catalogCity?.id;
    if (nextCity == _city && nextCityId == _cityId && _areaId == null) {
      notifyListeners();
      return;
    }
    _city = nextCity;
    _cityId = nextCityId;
    _area = null;
    _areaId = null;
    _areaCityId = null;
    notifyListeners();
    _store.writeSelectedCity(nextCity);
    _persist();
  }

  void setArea(String? area, {String? id, String? parentCityId}) {
    if (area == null) {
      if (_areaId == null && _area == null) return;
      _area = null;
      _areaId = null;
      _areaCityId = null;
      notifyListeners();
      _persist();
      return;
    }
    final city = _catalogCity(id: _cityId, name: _city);
    final catalogArea = city?.areas
        .where((item) => item.id == id || item.name == area)
        .firstOrNull;
    if (city == null || catalogArea == null) return;
    if (_areaId == catalogArea.id) {
      notifyListeners();
      return;
    }
    _area = catalogArea.name;
    _areaId = catalogArea.id;
    _areaCityId = city.id;
    notifyListeners();
    _persist();
  }

  void _resolveCatalogSelection() {
    final preference = _restoredPreference;
    final city = _catalogCity(
          id: _blankToNull(preference?.cityId) ?? _cityId,
          name: preference?.cityLabel ?? _city,
        ) ??
        _defaultCatalogCity();
    _city = city?.name ?? _fallbackCity(preference?.cityLabel ?? _city);
    _cityId = city?.id;
    final area = city?.areas
        .where((item) =>
            item.id == _blankToNull(preference?.areaId) ||
            item.name == _blankToNull(preference?.areaLabel))
        .firstOrNull;
    _area = area?.name;
    _areaId = area?.id;
    _areaCityId = area == null ? null : city!.id;
    _restoredPreference = null;
    notifyListeners();
    _persist();
  }

  PublicCity? _catalogCity({String? id, String? name}) {
    final normalizedId = _blankToNull(id);
    if (normalizedId != null) {
      return _cities.where((item) => item.id == normalizedId).firstOrNull;
    }
    final normalizedName = _blankToNull(name);
    return normalizedName == null
        ? null
        : _cities.where((item) => item.name == normalizedName).firstOrNull;
  }

  PublicCity? _defaultCatalogCity() =>
      _cities
          .where((item) => item.name == AppStrings.defaultCity)
          .firstOrNull ??
      _cities.firstOrNull;

  String? _blankToNull(String? value) {
    final trimmed = value?.trim();
    return trimmed == null || trimmed.isEmpty ? null : trimmed;
  }

  void _persist() {
    _store
        .writeSelectedLocation(SelectedLocationPreference(
          cityId: _cityId,
          cityLabel: _city,
          areaId: _areaId,
          areaLabel: _area,
          areaParentCityId: _areaCityId,
        ))
        .catchError((_) {});
  }

  String _fallbackCity(String? city) {
    final normalized = city?.trim() ?? '';
    return normalized.isEmpty ? AppStrings.defaultCity : normalized;
  }

  @visibleForTesting
  SelectedCityState.forTesting(SelectedCityStore store) : _store = store;

  @visibleForTesting
  void setCatalogForTesting(List<PublicCity> cities) {
    _cities = cities;
    _catalogLoad = Future<void>.value();
    _resolveCatalogSelection();
  }
}
