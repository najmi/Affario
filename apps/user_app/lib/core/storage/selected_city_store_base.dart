abstract class SelectedCityStore {
  Future<String?> readSelectedCity();

  Future<void> writeSelectedCity(String city);

  Future<void> clearSelectedCity();
}
