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
  UserLocationService({
    UserLocationGateway? gateway,
    DateTime Function()? now,
    Duration positionCacheTtl = _sessionPositionCacheTtl,
    Duration positionTimeout = _currentPositionTimeout,
  })  : _gateway = gateway ?? const GeolocatorUserLocationGateway(),
        _now = now ?? DateTime.now,
        _positionCacheTtl = positionCacheTtl,
        _positionTimeout = positionTimeout;

  // This cache is deliberately short-lived and memory-only. It is used only
  // after a new, explicit Nearby tap has verified service and permission.
  static const _sessionPositionCacheTtl = Duration(seconds: 45);
  static const _currentPositionTimeout = Duration(seconds: 10);

  final UserLocationGateway _gateway;
  final DateTime Function() _now;
  final Duration _positionCacheTtl;
  final Duration _positionTimeout;
  UserLocationPosition? _cachedPosition;
  DateTime? _cachedAt;

  /// Checks current service and permission state without requesting a position.
  /// Call this before reusing session-only coordinates after an explicit tap.
  Future<UserLocationUnavailable?> checkCurrentAvailability() async {
    try {
      if (!await _gateway.isServiceEnabled()) {
        return const UserLocationUnavailable(
          UserLocationUnavailableReason.servicesDisabled,
        );
      }
      return switch (await _gateway.checkPermission()) {
        UserLocationPermission.granted => null,
        UserLocationPermission.deniedForever => const UserLocationUnavailable(
            UserLocationUnavailableReason.permissionPermanentlyDenied,
          ),
        _ => const UserLocationUnavailable(
            UserLocationUnavailableReason.permissionDenied,
          ),
      };
    } catch (_) {
      return const UserLocationUnavailable(
        UserLocationUnavailableReason.lookupFailed,
      );
    }
  }

  Future<bool> openLocationSettings() => Geolocator.openLocationSettings();

  Future<bool> openAppSettings() => Geolocator.openAppSettings();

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

      final cached = _freshCachedPosition();
      if (cached != null) {
        return UserLocationAvailable(
          latitude: cached.latitude,
          longitude: cached.longitude,
        );
      }

      final position =
          await _gateway.getCurrentPosition().timeout(_positionTimeout);
      _cachedPosition = position;
      _cachedAt = _now();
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

  UserLocationPosition? _freshCachedPosition() {
    final cached = _cachedPosition;
    final cachedAt = _cachedAt;
    if (cached == null || cachedAt == null) return null;
    final age = _now().difference(cachedAt);
    if (age.isNegative || age > _positionCacheTtl) return null;
    return cached;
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
      locationSettings: const LocationSettings(
        accuracy: LocationAccuracy.low,
        timeLimit: Duration(seconds: 10),
      ),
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
