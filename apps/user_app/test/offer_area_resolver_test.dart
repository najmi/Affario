import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/location/offer_area_resolver.dart';
import 'package:flutter_test/flutter_test.dart';

PublicOffer _offer({required String scope, Map<String, Object?>? branch}) {
  return PublicOffer.fromJson({
    'id': 'offer-1',
    'title': 'عرض',
    'scope': scope,
    'store': {'id': 'store-1', 'nameAr': 'متجر'},
    'branch': branch,
    'startDate': '2026-12-01',
    'endDate': '2027-01-31',
  });
}

void main() {
  test('store-wide offer with no address says it is at all branches', () {
    final area = OfferAreaResolver.resolve(_offer(scope: 'store'));
    expect(area.displayLocation, storeWideOfferLocation);
    expect(area.fullLocation, storeWideOfferLocation);
  });

  test('branch offer keeps its branch address', () {
    final area = OfferAreaResolver.resolve(_offer(
      scope: 'branch',
      branch: {'id': 'b1', 'name': 'الفرع', 'address': 'طرابلس / الأندلس'},
    ));
    expect(area.fullLocation, 'طرابلس / الأندلس');
  });

  test('branch offer with no address still says location not set', () {
    final area = OfferAreaResolver.resolve(_offer(
      scope: 'branch',
      branch: {'id': 'b1', 'name': 'الفرع'},
    ));
    expect(area.fullLocation, 'الموقع غير محدد');
  });
}
