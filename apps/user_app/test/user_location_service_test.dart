import 'package:affario_user_app/core/location/user_location_service.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('returns coordinates after granted permission and a successful lookup',
      () async {
    final service = UserLocationService(
      gateway: _FakeUserLocationGateway(
        permission: UserLocationPermission.granted,
        position:
            const UserLocationPosition(latitude: 32.8872, longitude: 13.1913),
      ),
    );

    final result = await service.requestCurrentLocation();

    expect(result, isA<UserLocationAvailable>());
    final location = result as UserLocationAvailable;
    expect(location.latitude, 32.8872);
    expect(location.longitude, 13.1913);
  });

  test('maps a denied permission to an app-safe unavailable state', () async {
    final service = UserLocationService(
      gateway: _FakeUserLocationGateway(
        permission: UserLocationPermission.denied,
        requestedPermission: UserLocationPermission.denied,
      ),
    );

    final result = await service.requestCurrentLocation();

    expect((result as UserLocationUnavailable).reason,
        UserLocationUnavailableReason.permissionDenied);
  });

  test('maps permanent denial to an app-safe unavailable state', () async {
    final service = UserLocationService(
      gateway: _FakeUserLocationGateway(
        permission: UserLocationPermission.deniedForever,
      ),
    );

    final result = await service.requestCurrentLocation();

    expect((result as UserLocationUnavailable).reason,
        UserLocationUnavailableReason.permissionPermanentlyDenied);
  });

  test('returns services disabled before checking permission', () async {
    final gateway = _FakeUserLocationGateway(serviceEnabled: false);
    final result =
        await UserLocationService(gateway: gateway).requestCurrentLocation();

    expect((result as UserLocationUnavailable).reason,
        UserLocationUnavailableReason.servicesDisabled);
    expect(gateway.didCheckPermission, isFalse);
  });

  test('maps gateway errors to an app-safe lookup failure', () async {
    final result = await UserLocationService(
      gateway: _FakeUserLocationGateway(throwOnLookup: true),
    ).requestCurrentLocation();

    expect((result as UserLocationUnavailable).reason,
        UserLocationUnavailableReason.lookupFailed);
  });
}

class _FakeUserLocationGateway implements UserLocationGateway {
  _FakeUserLocationGateway({
    this.serviceEnabled = true,
    this.permission = UserLocationPermission.granted,
    UserLocationPermission? requestedPermission,
    this.position = const UserLocationPosition(latitude: 0, longitude: 0),
    this.throwOnLookup = false,
  }) : requestedPermission = requestedPermission ?? permission;

  final bool serviceEnabled;
  final UserLocationPermission permission;
  final UserLocationPermission requestedPermission;
  final UserLocationPosition position;
  final bool throwOnLookup;
  bool didCheckPermission = false;

  @override
  Future<UserLocationPermission> checkPermission() async {
    didCheckPermission = true;
    return permission;
  }

  @override
  Future<UserLocationPosition> getCurrentPosition() async {
    if (throwOnLookup) throw StateError('location unavailable');
    return position;
  }

  @override
  Future<bool> isServiceEnabled() async => serviceEnabled;

  @override
  Future<UserLocationPermission> requestPermission() async =>
      requestedPermission;
}
