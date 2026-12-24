import 'package:affario_user_app/core/api/public_browsing_adapters.dart';
import 'package:affario_user_app/core/widgets/home_deal_card.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  final beforeUtcMidnight = DateTime.utc(2026, 8, 27, 22, 30);

  test('uses the backend UTC date-only publishability boundary', () {
    expect(
      offerExpiryLabel('2026-08-27', now: beforeUtcMidnight),
      'ينتهي اليوم',
    );
    expect(
      offerExpiryLabel('2026-08-26', now: beforeUtcMidnight),
      'انتهى العرض',
    );
    expect(
      offerExpiryLabel('2026-08-28', now: beforeUtcMidnight),
      'ينتهي غداً',
    );
  });

  test('counts days with correct Arabic plural forms', () {
    final now = DateTime.utc(2026, 12, 23, 12);
    expect(offerExpiryLabel('2026-12-25', now: now), 'ينتهي خلال يومين');
    expect(offerExpiryLabel('2026-12-28', now: now), 'ينتهي خلال 5 أيام');
    expect(offerExpiryLabel('2027-01-02', now: now), 'ينتهي خلال 10 أيام');
    expect(offerExpiryLabel('2027-01-07', now: now), 'ينتهي خلال 15 يوماً');
    expect(offerExpiryLabel('2027-01-22', now: now), 'ينتهي خلال 30 يوماً');
  });

  test('shows the end date for offers ending more than 30 days away', () {
    final now = DateTime.utc(2026, 12, 23, 12);
    expect(offerExpiryLabel('2027-01-31', now: now), 'ينتهي في 31 يناير 2027');
    expect(offerExpiryLabel('2030-12-31', now: now), 'ينتهي في 31 ديسمبر 2030');
  });

  test('home card chip shortens the expiry label', () {
    final now = DateTime(2027, 1, 1);
    expect(compactExpiryLabel('ينتهي اليوم', now: now), 'اليوم');
    expect(compactExpiryLabel('ينتهي خلال يومين', now: now), 'يومان');
    expect(compactExpiryLabel('ينتهي خلال 5 أيام', now: now), '5 أيام');
    expect(compactExpiryLabel('ينتهي خلال 15 يوماً', now: now), '15 يوماً');
    expect(compactExpiryLabel('ينتهي في 31 مارس 2027', now: now), '31 مارس');
    expect(
      compactExpiryLabel('ينتهي في 31 ديسمبر 2030', now: now),
      '31 ديسمبر 2030',
    );
  });
}
