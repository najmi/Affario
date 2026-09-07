import 'package:affario_user_app/core/utils/external_action_helper.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('store map destination availability', () {
    test('coordinates are usable even when descriptive metadata is missing', () {
      expect(
        ExternalActionHelper.hasMapDestination(
          latitude: 32.8872,
          longitude: 13.1913,
          address: null,
        ),
        isTrue,
      );
    });

    test('a non-empty address remains a usable map destination', () {
      expect(
        ExternalActionHelper.hasMapDestination(
          latitude: null,
          longitude: null,
          address: 'Tripoli',
        ),
        isTrue,
      );
    });

    test('missing coordinates and address has no map destination', () {
      expect(
        ExternalActionHelper.hasMapDestination(
          latitude: null,
          longitude: null,
          address: '   ',
        ),
        isFalse,
      );
    });
  });
}
