import 'selected_city_store_base.dart';

SelectedCityStore createSelectedCityStore() => _StubSelectedCityStore();

class _StubSelectedCityStore implements SelectedCityStore {
  @override
  Future<void> clearSelectedCity() async {}

  @override
  Future<String?> readSelectedCity() async => null;

  @override
  Future<void> writeSelectedCity(String city) async {}
}
