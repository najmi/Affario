import 'package:geolocator/geolocator.dart';

sealed class UserLocationResult {
  const UserLocationResult();
}

class UserLocationAvailable extends UserLocationResult {
  const UserLocationAvailable({
    required this.latitude,
    required this.longitude,
  });

  final double latitude;
  final double longitude;
}

class UserLocationUnavailable extends UserLocationResult {
  const UserLocationUnavailable(this.reason);

  final UserLocationUnavailableReason reason;
}

enum UserLocationUnavailableReason {
  servicesDisabled,
  permissionDenied,
  permissionPermanentlyDenied,
  lookupFailed,
}

enum UserLocationPermission { granted, denied, deniedForever }

class UserLocationPosition {
  const UserLocationPosition({
    required this.latitude,
    required this.longitude,
  });

  final double latitude;
  final double longitude;
}

abstract interface class UserLocationGateway {
  Future<bool> isServiceEnabled();
  Future<UserLocationPermission> checkPermission();
  Future<UserLocationPermission> requestPermission();
  Future<UserLocationPosition> getCurrentPosition();
}

class UserLocationService {
  UserLocationService({UserLocationGateway? gateway})
      : _gateway = gateway ?? const GeolocatorUserLocationGateway();

  final UserLocationGateway _gateway;

  /// This method is called only from an explicit user action, never at startup.
  Future<UserLocationResult> requestCurrentLocation() async {
    try {
      if (!await _gateway.isServiceEnabled()) {
        return const UserLocationUnavailable(
          UserLocationUnavailableReason.servicesDisabled,
        );
      }

      var permission = await _gateway.checkPermission();
      if (permission == UserLocationPermission.denied) {
        permission = await _gateway.requestPermission();
      }

      if (permission == UserLocationPermission.deniedForever) {
        return const UserLocationUnavailable(
          UserLocationUnavailableReason.permissionPermanentlyDenied,
        );
      }
      if (permission != UserLocationPermission.granted) {
        return const UserLocationUnavailable(
          UserLocationUnavailableReason.permissionDenied,
        );
      }

      final position = await _gateway.getCurrentPosition();
      return UserLocationAvailable(
        latitude: position.latitude,
        longitude: position.longitude,
      );
    } catch (_) {
      return const UserLocationUnavailable(
        UserLocationUnavailableReason.lookupFailed,
      );
    }
  }
}

class GeolocatorUserLocationGateway implements UserLocationGateway {
  const GeolocatorUserLocationGateway();

  @override
  Future<bool> isServiceEnabled() => Geolocator.isLocationServiceEnabled();

  @override
  Future<UserLocationPermission> checkPermission() async =>
      _permissionFromGeolocator(await Geolocator.checkPermission());

  @override
  Future<UserLocationPermission> requestPermission() async =>
      _permissionFromGeolocator(await Geolocator.requestPermission());

  @override
  Future<UserLocationPosition> getCurrentPosition() async {
    final position = await Geolocator.getCurrentPosition(
      locationSettings: const LocationSettings(accuracy: LocationAccuracy.low),
    );
    return UserLocationPosition(
      latitude: position.latitude,
      longitude: position.longitude,
    );
  }
}

UserLocationPermission _permissionFromGeolocator(
    LocationPermission permission) {
  return switch (permission) {
    LocationPermission.always ||
    LocationPermission.whileInUse =>
      UserLocationPermission.granted,
    LocationPermission.deniedForever => UserLocationPermission.deniedForever,
    _ => UserLocationPermission.denied,
  };
}
