import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('parses non-negative active offer counts in the location catalog', () {
    final catalog = PublicLocationCatalog.fromJson({
      'cities': [
        {
          'id': 'city-1',
          'name': 'طرابلس',
          'activeOffersCount': 12,
          'areas': [
            {
              'id': 'area-1',
              'name': 'حي الأندلس',
              'activeOffersCount': 3,
            },
          ],
        },
      ],
    });

    expect(catalog.cities.single.activeOffersCount, 12);
    expect(catalog.cities.single.areas.single.activeOffersCount, 3);
  });

  test(
      'defaults absent or invalid location counts to zero without changing IDs',
      () {
    final catalog = PublicLocationCatalog.fromJson({
      'cities': [
        {
          'id': 'city-1',
          'name': 'طرابلس',
          'areas': [
            {
              'id': 'area-1',
              'name': 'حي الأندلس',
              'activeOffersCount': -1,
            },
          ],
        },
      ],
    });

    expect(catalog.cities.single.id, 'city-1');
    expect(catalog.cities.single.activeOffersCount, 0);
    expect(catalog.cities.single.areas.single.id, 'area-1');
    expect(catalog.cities.single.areas.single.activeOffersCount, 0);
  });
}
