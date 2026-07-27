import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/search/location_catalog_resolver.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const catalog = PublicLocationCatalog(cities: [
    PublicCity(
        id: 'city-1',
        name: '\u0637\u0631\u0627\u0628\u0644\u0633',
        areas: [
          PublicArea(
              id: 'area-1',
              name: '\u062d\u064a \u0627\u0644\u0623\u0646\u062f\u0644\u0633'),
        ]),
  ]);

  test('resolves typed area to canonical IDs and removes it from text', () {
    final result = LocationCatalogResolver.resolve(
        '\u0643\u0627\u0641\u064a\u0647 \u062d\u064a \u0627\u0644\u0627\u0646\u062f\u0644\u0633',
        catalog);
    expect(result.text, '\u0643\u0627\u0641\u064a\u0647');
    expect(result.cityId, 'city-1');
    expect(result.areaId, 'area-1');
  });

  test('keeps unknown location-like text and falls back to shared IDs', () {
    final result = LocationCatalogResolver.resolve(
        '\u0643\u0627\u0641\u064a\u0647 \u0627\u0644\u0645\u0631\u062c',
        catalog,
        sharedCityId: 'city-1',
        sharedAreaId: 'area-1');
    expect(result.text,
        '\u0643\u0627\u0641\u064a\u0647 \u0627\u0644\u0645\u0631\u062c');
    expect(result.areaId, 'area-1');
  });
}
