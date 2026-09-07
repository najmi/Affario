import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/features/home/home_screen.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('Nearby Hero shows directions only for its mapped destination', () {
    expect(
      shouldShowNearbyHeroDirections(
        nearbyActive: true,
        deal: _deal(withDestination: true),
      ),
      isTrue,
    );
  });

  test('Nearby Hero hides directions without mapped coordinates', () {
    expect(
      shouldShowNearbyHeroDirections(
        nearbyActive: true,
        deal: _deal(withDestination: false),
      ),
      isFalse,
    );
  });

  test('Normal Hero never shows the Nearby directions action', () {
    expect(
      shouldShowNearbyHeroDirections(
        nearbyActive: false,
        deal: _deal(withDestination: true),
      ),
      isFalse,
    );
  });
}

MockDeal _deal({required bool withDestination}) => MockDeal(
      id: 'hero-offer',
      title: 'عرض قريب',
      storeName: 'متجر قريب',
      category: 'مطاعم',
      area: 'قرقارش',
      discountLabel: '20%',
      endsIn: 'اليوم',
      availabilityNote: 'متاح',
      distanceKm: 1.2,
      navigationBranchId: withDestination ? 'nearby-branch' : null,
      navigationLatitude: withDestination ? 32.8872 : null,
      navigationLongitude: withDestination ? 13.1913 : null,
    );
