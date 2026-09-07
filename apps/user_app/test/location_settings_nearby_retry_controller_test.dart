import 'package:affario_user_app/core/state/near_me_state.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('does nothing on resume without an explicit settings request', () {
    final controller = LocationSettingsNearbyRetryController();
    expect(controller.takeOnResume(isResolving: false), isFalse);
  });

  test('consumes a settings-originated retry exactly once before retrying', () {
    final controller = LocationSettingsNearbyRetryController();
    controller.markPending();

    expect(controller.takeOnResume(isResolving: false), isTrue);
    expect(controller.takeOnResume(isResolving: false), isFalse);
  });

  test('does not consume while resolving and clears on cancellation', () {
    final controller = LocationSettingsNearbyRetryController();
    controller.markPending();
    expect(controller.takeOnResume(isResolving: true), isFalse);
    controller.clear();
    expect(controller.takeOnResume(isResolving: false), isFalse);
  });
}
