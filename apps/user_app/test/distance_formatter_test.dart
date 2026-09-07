import 'package:affario_user_app/core/utils/distance_formatter.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('formats nearby distances as approximate geographic distance', () {
    expect(formatDistanceKm(0.42), 'حوالي 420 م');
    expect(formatDistanceKm(1.26), 'حوالي 1.3 كم');
  });

  test('formats compact nearby distances for narrow cards', () {
    expect(formatDistanceKm(0.42, compact: true), '≈ 420 م');
    expect(formatDistanceKm(8.2, compact: true), '≈ 8.2 كم');
  });

  test('does not fabricate invalid distances', () {
    expect(formatDistanceKm(null), isNull);
    expect(formatDistanceKm(-1), isNull);
    expect(formatDistanceKm(double.nan), isNull);
  });
}
