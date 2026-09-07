import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/location/store_branch_resolver.dart';
import 'package:affario_user_app/core/location/user_location_service.dart';
import 'package:flutter_test/flutter_test.dart';

Branch _branch(
  String id, {
  String? areaId,
  double? latitude,
  double? longitude,
}) {
  return Branch(
    id: id,
    name: 'فرع $id',
    areaId: areaId,
    latitude: latitude,
    longitude: longitude,
  );
}

void main() {
  final branchA =
      _branch('a', areaId: 'area-a', latitude: 32.88, longitude: 13.19);
  final branchB =
      _branch('b', areaId: 'area-b', latitude: 32.90, longitude: 13.22);

  test('returns no primary destination when the store has no active branches', () {
    final resolution = resolveStoreBranches(branches: const []);

    expect(resolution.branches, isEmpty);
    expect(resolution.primaryDestination, isNull);
  });

  test('uses the exact branch for a branch-scoped offer before nearby context',
      () {
    final resolution = resolveStoreBranches(
      branches: [branchA, branchB],
      offerBranchId: 'b',
      nearbyPosition:
          const UserLocationPosition(latitude: 32.88, longitude: 13.19),
    );

    expect(resolution.primaryDestination?.branch.id, 'b');
    expect(
      resolution.primaryDestination?.preference,
      StoreBranchPreference.offer,
    );
    expect(resolution.branches.map((branch) => branch.branch.id), ['b', 'a']);
  });

  test('uses the nearest valid branch for a store-scoped offer in Nearby', () {
    final resolution = resolveStoreBranches(
      branches: [branchB, branchA],
      nearbyPosition:
          const UserLocationPosition(latitude: 32.88, longitude: 13.19),
    );

    expect(resolution.primaryDestination?.branch.id, 'a');
    expect(
      resolution.primaryDestination?.preference,
      StoreBranchPreference.nearby,
    );
    expect(resolution.branches.map((branch) => branch.branch.id), ['a', 'b']);
    expect(resolution.primaryDestination?.distanceKm, isNotNull);
  });

  test('uses a selected-area branch when Nearby and offer context are absent', () {
    final resolution = resolveStoreBranches(
      branches: [branchA, branchB],
      selectedAreaId: 'area-b',
    );

    expect(resolution.primaryDestination?.branch.id, 'b');
    expect(
      resolution.primaryDestination?.preference,
      StoreBranchPreference.area,
    );
  });

  test('falls back deterministically to the first valid active branch', () {
    final resolution = resolveStoreBranches(
      branches: [_branch('missing'), branchB, branchA],
      selectedAreaId: 'unmatched-area',
    );

    expect(resolution.primaryDestination?.branch.id, 'b');
    expect(
      resolution.primaryDestination?.preference,
      StoreBranchPreference.fallback,
    );
    expect(
      resolution.branches.map((branch) => branch.branch.id),
      ['b', 'missing', 'a'],
    );
  });

  test('does not select an area branch without valid coordinates', () {
    final resolution = resolveStoreBranches(
      branches: [
        _branch('area-missing', areaId: 'area-b', latitude: 91, longitude: 13),
        branchA,
      ],
      selectedAreaId: 'area-b',
    );

    expect(resolution.primaryDestination?.branch.id, 'a');
    expect(
      resolution.primaryDestination?.preference,
      StoreBranchPreference.fallback,
    );
  });

  test('keeps all active branches visible even without a map destination', () {
    final resolution = resolveStoreBranches(
      branches: [_branch('missing')],
    );

    expect(resolution.branches, hasLength(1));
    expect(resolution.primaryDestination, isNull);
    expect(resolution.branches.single.hasNavigationDestination, isFalse);
  });
}
