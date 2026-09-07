import 'package:affario_user_app/features/home/home_screen.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('Home Nearby offer request sort', () {
    test('uses Nearby wording for the default and category-aware headings', () {
      expect(nearbyOffersSectionTitle(null), 'عروض قريبة منك');
      expect(nearbyOffersSectionTitle('مقاهي'), 'عروض مقاهي قريبة منك');
    });

    test('hands Nearby distance ordering to View All without Latest', () {
      expect(
        homeViewAllOfferSort(nearbyActive: true, sort: 'latest'),
        'nearby',
      );
      expect(
        homeViewAllOfferSort(
          nearbyActive: true,
          sort: 'highest_discount',
        ),
        'highest_discount',
      );
    });

    test('keeps supported explicit Nearby secondary sorts for the Offers handoff', () {
      expect(
        homeViewAllOfferSort(nearbyActive: true, sort: 'ending_soon'),
        'ending_soon',
      );
    });

    test('uses distance ordering only without an explicit offer sort', () {
      expect(
        homeOfferSortForRequest(nearbyActive: true, sort: 'latest'),
        'nearby',
      );
    });

    test('preserves supported explicit sorts while Nearby is active', () {
      for (final sort in ['highest_discount', 'ending_soon']) {
        expect(
          homeOfferSortForRequest(nearbyActive: true, sort: sort),
          sort,
        );
      }
    });

    test('preserves normal sorting when Nearby is inactive', () {
      expect(
        homeOfferSortForRequest(nearbyActive: false, sort: 'latest'),
        'latest',
      );
    });

    test('normalizes hidden legacy Popular state to the visible default', () {
      expect(
        homeOfferSortForRequest(nearbyActive: false, sort: 'popular'),
        'latest',
      );
      expect(
        homeViewAllOfferSort(nearbyActive: true, sort: 'popular'),
        'nearby',
      );
    });
  });
}
