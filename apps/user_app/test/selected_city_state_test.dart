import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/state/selected_city_state.dart';
import 'package:affario_user_app/core/storage/selected_city_store_base.dart';
import 'package:flutter_test/flutter_test.dart';

const _catalog = [
  PublicCity(
    id: 'tripoli',
    name: 'طرابلس',
    areas: [PublicArea(id: 'andalus', name: 'حي الأندلس')],
  ),
  PublicCity(
    id: 'e2e',
    name: 'طرابلس E2E',
    areas: [PublicArea(id: 'e2e-area', name: 'حي E2E')],
  ),
];

void main() {
  test('accepts a catalog city outside the legacy pilot list as an exact pair',
      () {
    final state = _state();

    state.setCity('طرابلس E2E', id: 'e2e');

    expect(state.city, 'طرابلس E2E');
    expect(state.cityId, 'e2e');
    expect(state.areaId, isNull);
  });

  test('changing city clears the previous area atomically', () {
    final state = _state();
    state.setArea('حي الأندلس', id: 'andalus', parentCityId: 'tripoli');

    state.setCity('طرابلس E2E', id: 'e2e');

    expect(state.cityId, 'e2e');
    expect(state.area, isNull);
    expect(state.areaId, isNull);
  });

  test('all areas clears only the area while preserving the city', () {
    final state = _state();
    state.setArea('حي الأندلس', id: 'andalus', parentCityId: 'tripoli');

    state.setArea(null);

    expect(state.city, 'طرابلس');
    expect(state.cityId, 'tripoli');
    expect(state.areaId, isNull);
    expect(state.locationLabel, 'طرابلس / كل المناطق');
  });

  test('restores a valid persisted city and area from catalog records',
      () async {
    final store = _MemoryStore(
      const SelectedLocationPreference(
        cityId: 'tripoli',
        cityLabel: 'اسم قديم',
        areaId: 'andalus',
        areaLabel: 'اسم منطقة قديم',
        areaParentCityId: 'tripoli',
      ),
    );
    final state = SelectedCityState.forTesting(store);

    await state.restore();
    state.setCatalogForTesting(_catalog);

    expect(state.city, 'طرابلس');
    expect(state.cityId, 'tripoli');
    expect(state.area, 'حي الأندلس');
    expect(state.areaId, 'andalus');
  });

  test('restores catalog names and rejects an area from another city',
      () async {
    final store = _MemoryStore(
      const SelectedLocationPreference(
        cityId: 'e2e',
        cityLabel: 'اسم قديم',
        areaId: 'andalus',
        areaLabel: 'حي الأندلس',
        areaParentCityId: 'tripoli',
      ),
    );
    final state = SelectedCityState.forTesting(store);

    await state.restore();
    state.setCatalogForTesting(_catalog);

    expect(state.city, 'طرابلس E2E');
    expect(state.cityId, 'e2e');
    expect(state.area, isNull);
    expect(state.areaId, isNull);
  });

  test('an invalid persisted city ID falls back without retaining that ID',
      () async {
    final store = _MemoryStore(
      const SelectedLocationPreference(
        cityId: 'missing',
        cityLabel: 'اسم غير صالح',
      ),
    );
    final state = SelectedCityState.forTesting(store);

    await state.restore();
    state.setCatalogForTesting(_catalog);

    expect(state.city, 'طرابلس');
    expect(state.cityId, 'tripoli');
  });
}

SelectedCityState _state() {
  final state = SelectedCityState.forTesting(_MemoryStore(null));
  state.setCatalogForTesting(_catalog);
  return state;
}

class _MemoryStore implements SelectedCityStore {
  _MemoryStore(this.preference);

  SelectedLocationPreference? preference;

  @override
  Future<void> clearSelectedCity() async {}

  @override
  Future<SelectedLocationPreference?> readSelectedLocation() async =>
      preference;

  @override
  Future<String?> readSelectedCity() async => preference?.cityLabel;

  @override
  Future<void> writeSelectedCity(String city) async {}

  @override
  Future<void> writeSelectedLocation(SelectedLocationPreference value) async {
    preference = value;
  }
}
