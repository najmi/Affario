import 'package:affario_user_app/core/api/public_browsing_adapters.dart';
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
}
