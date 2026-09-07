import 'dart:async';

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

  test('checks current availability without requesting permission', () async {
    final gateway = _FakeUserLocationGateway(
      permission: UserLocationPermission.deniedForever,
    );

    final unavailable =
        await UserLocationService(gateway: gateway).checkCurrentAvailability();

    expect(unavailable?.reason,
        UserLocationUnavailableReason.permissionPermanentlyDenied);
    expect(gateway.didCheckPermission, isTrue);
  });

  test('maps gateway errors to an app-safe lookup failure', () async {
    final result = await UserLocationService(
      gateway: _FakeUserLocationGateway(throwOnLookup: true),
    ).requestCurrentLocation();

    expect((result as UserLocationUnavailable).reason,
        UserLocationUnavailableReason.lookupFailed);
  });

  test('reuses a fresh in-memory position but refreshes after cache expiry',
      () async {
    var now = DateTime(2026, 9, 3, 12);
    final gateway = _FakeUserLocationGateway();
    final service = UserLocationService(
      gateway: gateway,
      now: () => now,
      positionCacheTtl: const Duration(seconds: 45),
    );

    await service.requestCurrentLocation();
    now = now.add(const Duration(seconds: 44));
    await service.requestCurrentLocation();
    expect(gateway.lookupCount, 1);

    now = now.add(const Duration(seconds: 2));
    await service.requestCurrentLocation();
    expect(gateway.lookupCount, 2);
  });

  test('does not reuse cache when service or permission is no longer valid',
      () async {
    final gateway = _FakeUserLocationGateway();
    final service = UserLocationService(gateway: gateway);
    await service.requestCurrentLocation();

    gateway.serviceEnabled = false;
    expect(
      (await service.requestCurrentLocation() as UserLocationUnavailable)
          .reason,
      UserLocationUnavailableReason.servicesDisabled,
    );
    gateway.serviceEnabled = true;
    gateway.permission = UserLocationPermission.denied;
    gateway.requestedPermission = UserLocationPermission.denied;
    expect(
      (await service.requestCurrentLocation() as UserLocationUnavailable)
          .reason,
      UserLocationUnavailableReason.permissionDenied,
    );
    expect(gateway.lookupCount, 1);
  });

  test('maps a bounded lookup timeout to the recoverable failure path',
      () async {
    final result = await UserLocationService(
      gateway: _FakeUserLocationGateway(neverCompletesLookup: true),
      positionTimeout: const Duration(milliseconds: 10),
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
    this.neverCompletesLookup = false,
  }) : requestedPermission = requestedPermission ?? permission;

  bool serviceEnabled;
  UserLocationPermission permission;
  UserLocationPermission requestedPermission;
  final UserLocationPosition position;
  final bool throwOnLookup;
  final bool neverCompletesLookup;
  bool didCheckPermission = false;
  int lookupCount = 0;

  @override
  Future<UserLocationPermission> checkPermission() async {
    didCheckPermission = true;
    return permission;
  }

  @override
  Future<UserLocationPosition> getCurrentPosition() async {
    lookupCount += 1;
    if (neverCompletesLookup) return Completer<UserLocationPosition>().future;
    if (throwOnLookup) throw StateError('location unavailable');
    return position;
  }

  @override
  Future<bool> isServiceEnabled() async => serviceEnabled;

  @override
  Future<UserLocationPermission> requestPermission() async =>
      requestedPermission;
}
