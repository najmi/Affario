import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/api/public_browsing_adapters.dart';
import 'package:affario_user_app/core/widgets/offer_navigation_action.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('branch-scoped offer exposes its assigned branch navigation destination', () {
    final deal = offerToMock(PublicOffer.fromJson({
      'id': 'branch-offer',
      'title': 'Offer',
      'branch': {
        'id': 'assigned-branch',
        'latitude': 32.8872,
        'longitude': 13.1913,
      },
    }));

    expect(deal.navigationBranchId, 'assigned-branch');
    expect(deal.navigationLatitude, 32.8872);
    expect(deal.navigationLongitude, 13.1913);
    expect(OfferNavigationAction.isAvailable(deal), isTrue);
  });

  test('Nearby offer preserves the branch that produced its distance', () {
    final deal = offerToMock(PublicOffer.fromJson({
      'id': 'nearby-offer',
      'title': 'Offer',
      'nearestBranchId': 'nearest-branch',
      'distanceKm': 1.2,
      'navigationBranchId': 'nearest-branch',
      'navigationLatitude': 32.9,
      'navigationLongitude': 13.2,
    }));

    expect(deal.nearestBranchId, deal.navigationBranchId);
    expect(deal.distanceKm, 1.2);
    expect(OfferNavigationAction.isAvailable(deal), isTrue);
  });

  test('offer without a reliable branch destination hides navigation', () {
    final deal = offerToMock(PublicOffer.fromJson({
      'id': 'store-offer',
      'title': 'Offer',
      'nearestBranchId': 'not-enough-without-coordinates',
    }));

    expect(OfferNavigationAction.isAvailable(deal), isFalse);
  });
}
