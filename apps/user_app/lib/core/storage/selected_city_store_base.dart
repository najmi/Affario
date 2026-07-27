abstract class SelectedCityStore {
  Future<String?> readSelectedCity();

  Future<void> writeSelectedCity(String city);

  Future<void> clearSelectedCity();

  Future<SelectedLocationPreference?> readSelectedLocation();

  Future<void> writeSelectedLocation(SelectedLocationPreference preference);
}

class SelectedLocationPreference {
  const SelectedLocationPreference({
    required this.cityId,
    required this.cityLabel,
    this.areaId,
    this.areaLabel,
    this.areaParentCityId,
  });

  final String? cityId;
  final String? cityLabel;
  final String? areaId;
  final String? areaLabel;
  final String? areaParentCityId;
}
