import 'package:flutter/foundation.dart';

import '../constants/app_strings.dart';
import '../storage/selected_city_store.dart';

class SelectedCityState extends ChangeNotifier {
  SelectedCityState._();

  static final SelectedCityState instance = SelectedCityState._();
  final SelectedCityStore _store = createSelectedCityStore();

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
  bool _loaded = false;

  String get city => _city;

  Future<void> restore() async {
    if (_loaded) return;
    _loaded = true;
    final storedCity = await _store.readSelectedCity();
    final city = _validatedCity(storedCity);
    if (city == _city) return;
    _city = city;
    notifyListeners();
  }

  void setCity(String city) {
    final normalized = _validatedCity(city);
    if (normalized.isEmpty || normalized == _city) return;
    _city = normalized;
    notifyListeners();
    _store.writeSelectedCity(normalized);
  }

  String _validatedCity(String? city) {
    final normalized = city?.trim() ?? '';
    if (pilotCities.contains(normalized)) return normalized;
    return AppStrings.defaultCity;
  }
}
