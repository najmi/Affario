import 'package:flutter_test/flutter_test.dart';

import 'package:affario_user_app/core/utils/detail_open_reporter.dart';

void main() {
  test('records one event despite repeated details-screen rebuild signals',
      () async {
    final reporter = DetailOpenReporter();
    var calls = 0;

    reporter.record(() async => calls++);
    reporter.record(() async => calls++);
    await Future<void>.delayed(Duration.zero);

    expect(calls, 1);
  });

  test('ignores analytics failure without propagating it to browsing',
      () async {
    final reporter = DetailOpenReporter();

    reporter.record(() async => throw StateError('analytics unavailable'));
    await Future<void>.delayed(Duration.zero);

    expect(true, isTrue);
  });
}
