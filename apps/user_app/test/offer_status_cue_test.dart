import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/core/utils/offer_status_cue.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  final today = DateTime(2026, 8, 25);

  MockDeal deal({String? createdAt, String? endDate}) => MockDeal(
        id: 'offer',
        title: 'عرض',
        storeName: 'متجر',
        category: 'مطاعم',
        area: 'طرابلس',
        discountLabel: '20%',
        endsIn: 'ينتهي لاحقاً',
        availabilityNote: 'متاح',
        createdAt: createdAt,
        endDate: endDate,
      );

  test('created today and within three calendar days are New', () {
    expect(offerStatusCue(deal(createdAt: '2026-08-25'), now: today),
        OfferStatusCue.newOffer);
    expect(offerStatusCue(deal(createdAt: '2026-08-22'), now: today),
        OfferStatusCue.newOffer);
  });

  test('offers outside the New window do not get a New cue', () {
    expect(offerStatusCue(deal(createdAt: '2026-08-21'), now: today), isNull);
  });

  test('ending today through two calendar days is Ending Soon', () {
    expect(offerStatusCue(deal(endDate: '2026-08-25'), now: today),
        OfferStatusCue.endingSoon);
    expect(offerStatusCue(deal(endDate: '2026-08-27'), now: today),
        OfferStatusCue.endingSoon);
  });

  test(
      'ending after two days, expired, invalid, and missing dates are not urgent',
      () {
    expect(offerStatusCue(deal(endDate: '2026-08-28'), now: today), isNull);
    expect(offerStatusCue(deal(endDate: '2026-08-24'), now: today), isNull);
    expect(offerStatusCue(deal(endDate: 'not-a-date'), now: today), isNull);
    expect(offerStatusCue(deal(), now: today), isNull);
  });

  test('Ending Soon wins over New', () {
    expect(
      offerStatusCue(
        deal(createdAt: '2026-08-25', endDate: '2026-08-26'),
        now: today,
      ),
      OfferStatusCue.endingSoon,
    );
  });
}
