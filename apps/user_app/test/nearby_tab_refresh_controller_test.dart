import 'package:affario_user_app/core/state/near_me_state.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('defers a hidden-tab refresh and consumes it once when visible', () {
    final controller = NearbyTabRefreshController();

    expect(controller.onNearbyStateChanged(tabIsVisible: false), isFalse);
    expect(controller.takePendingRefresh(tabIsVisible: false), isFalse);
    expect(controller.takePendingRefresh(tabIsVisible: true), isTrue);
    expect(controller.takePendingRefresh(tabIsVisible: true), isFalse);
  });

  test('a visible tab refreshes immediately without a pending replay', () {
    final controller = NearbyTabRefreshController();

    expect(controller.onNearbyStateChanged(tabIsVisible: true), isTrue);
    expect(controller.takePendingRefresh(tabIsVisible: true), isFalse);
  });
}
