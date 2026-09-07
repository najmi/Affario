import 'dart:math' as math;

import '../api/public_api_models.dart';
import 'user_location_service.dart';

enum StoreBranchPreference { offer, nearby, area, fallback }

class ResolvedStoreBranch {
  const ResolvedStoreBranch({
    required this.branch,
    required this.preference,
    this.distanceKm,
  });

  final Branch branch;
  final StoreBranchPreference preference;
  final double? distanceKm;

  bool get hasNavigationDestination => _hasCoordinates(branch);
}

class StoreBranchResolution {
  const StoreBranchResolution({
    required this.branches,
    this.primaryDestination,
  });

  final List<ResolvedStoreBranch> branches;
  final ResolvedStoreBranch? primaryDestination;
}

StoreBranchResolution resolveStoreBranches({
  required List<Branch> branches,
  String? offerBranchId,
  String? selectedAreaId,
  UserLocationPosition? nearbyPosition,
}) {
  if (branches.isEmpty) return const StoreBranchResolution(branches: []);

  final offerBranch = _findById(branches, offerBranchId);
  if (offerBranch != null) {
    return _resolutionForPreferred(
      branches,
      offerBranch,
      StoreBranchPreference.offer,
    );
  }

  if (nearbyPosition != null && _hasCoordinates(nearbyPosition)) {
    final measured = branches
        .map(
          (branch) => (
            branch: branch,
            distanceKm: _hasCoordinates(branch)
                ? _distanceKm(nearbyPosition, branch)
                : null,
          ),
        )
        .toList(growable: false)
      ..sort((a, b) {
        final aDistance = a.distanceKm;
        final bDistance = b.distanceKm;
        if (aDistance == null && bDistance == null) return 0;
        if (aDistance == null) return 1;
        if (bDistance == null) return -1;
        return aDistance.compareTo(bDistance);
      });
    final nearest = measured.firstWhere(
      (entry) => entry.distanceKm != null,
      orElse: () => measured.first,
    );
    if (nearest.distanceKm != null) {
      return StoreBranchResolution(
        branches: measured
            .map(
              (entry) => ResolvedStoreBranch(
                branch: entry.branch,
                preference: entry.branch.id == nearest.branch.id
                    ? StoreBranchPreference.nearby
                    : StoreBranchPreference.fallback,
                distanceKm: entry.distanceKm,
              ),
            )
            .toList(growable: false),
        primaryDestination: ResolvedStoreBranch(
          branch: nearest.branch,
          preference: StoreBranchPreference.nearby,
          distanceKm: nearest.distanceKm,
        ),
      );
    }
  }

  final areaBranch = branches.where((branch) {
    return selectedAreaId != null && branch.areaId == selectedAreaId;
  }).where(_hasCoordinates).firstOrNull;
  if (areaBranch != null) {
    return _resolutionForPreferred(
      branches,
      areaBranch,
      StoreBranchPreference.area,
    );
  }

  final firstNavigable = branches.where(_hasCoordinates).firstOrNull;
  final preferred = firstNavigable ?? branches.first;
  return _resolutionForPreferred(
    branches,
    preferred,
    StoreBranchPreference.fallback,
  );
}

StoreBranchResolution _resolutionForPreferred(
  List<Branch> branches,
  Branch preferred,
  StoreBranchPreference preference,
) {
  final ordered = <Branch>[
    preferred,
    ...branches.where((branch) => branch.id != preferred.id),
  ];
  final resolved = ordered
      .map(
        (branch) => ResolvedStoreBranch(
          branch: branch,
          preference: branch.id == preferred.id
              ? preference
              : StoreBranchPreference.fallback,
        ),
      )
      .toList(growable: false);
  final primary = _hasCoordinates(preferred)
      ? resolved.first
      : preference == StoreBranchPreference.offer
          ? null
          : resolved.where((branch) => branch.hasNavigationDestination).firstOrNull;
  return StoreBranchResolution(
    branches: resolved,
    primaryDestination: primary,
  );
}

Branch? _findById(List<Branch> branches, String? id) {
  if (id == null || id.isEmpty) return null;
  for (final branch in branches) {
    if (branch.id == id) return branch;
  }
  return null;
}

bool _hasCoordinates(Object value) {
  final (latitude, longitude) = switch (value) {
    Branch(:final latitude, :final longitude) => (latitude, longitude),
    UserLocationPosition(:final latitude, :final longitude) =>
      (latitude, longitude),
    _ => (null, null),
  };
  return latitude != null &&
      longitude != null &&
      latitude.isFinite &&
      longitude.isFinite &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180;
}

double _distanceKm(UserLocationPosition origin, Branch destination) {
  const earthRadiusKm = 6371.0088;
  final latDelta = _radians(destination.latitude! - origin.latitude);
  final lngDelta = _radians(destination.longitude! - origin.longitude);
  final latitude1 = _radians(origin.latitude);
  final latitude2 = _radians(destination.latitude!);
  final a = math.sin(latDelta / 2) * math.sin(latDelta / 2) +
      math.cos(latitude1) *
          math.cos(latitude2) *
          math.sin(lngDelta / 2) *
          math.sin(lngDelta / 2);
  return earthRadiusKm * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a));
}

double _radians(double degrees) => degrees * math.pi / 180;
