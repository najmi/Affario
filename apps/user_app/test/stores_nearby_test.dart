import 'package:affario_user_app/core/api/api_client.dart';
import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/api/public_api_service.dart';
import 'package:affario_user_app/core/location/user_location_service.dart';
import 'package:affario_user_app/features/stores/stores_list_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('Nearby sends coordinates and displays returned distance',
      (tester) async {
    final api = _StoresApi();
    final locationService = UserLocationService(
      gateway: const _FakeGateway(
        position:
            const UserLocationPosition(latitude: 32.8872, longitude: 13.1913),
      ),
    );

    await tester.pumpWidget(_app(api, locationService));
    await tester.pump();

    expect(api.requests.single.lat, isNull);
    expect(api.requests.single.lng, isNull);

    await tester.tap(find.text('قريب منك'));
    await tester.pump();

    expect(api.requests.last.lat, 32.8872);
    expect(api.requests.last.lng, 13.1913);
    expect(find.text('1.2 كم'), findsOneWidget);
  });

  testWidgets('disabling Nearby returns to a normal store query',
      (tester) async {
    final api = _StoresApi();
    final locationService = UserLocationService(
      gateway: const _FakeGateway(
        position:
            const UserLocationPosition(latitude: 32.8872, longitude: 13.1913),
      ),
    );

    await tester.pumpWidget(_app(api, locationService));
    await tester.pump();
    await tester.tap(find.text('قريب منك'));
    await tester.pump();
    await tester.tap(find.text('قريب منك'));
    await tester.pump();

    expect(api.requests.last.lat, isNull);
    expect(api.requests.last.lng, isNull);
  });

  testWidgets('denied or disabled location leaves normal browsing available',
      (tester) async {
    final api = _StoresApi();
    final locationService = UserLocationService(
      gateway: const _FakeGateway(
        serviceEnabled: false,
        permission: UserLocationPermission.denied,
      ),
    );

    await tester.pumpWidget(_app(api, locationService));
    await tester.pump();
    await tester.tap(find.text('قريب منك'));
    await tester.pump();

    expect(api.requests, hasLength(1));
    expect(find.text('متجر قريب'), findsOneWidget);
  });
}

Widget _app(PublicApiService api, UserLocationService locationService) {
  return MaterialApp(
    home: Scaffold(
      body: StoresListScreen(
        publicApiService: api,
        userLocationService: locationService,
      ),
    ),
  );
}

class _StoresApi extends PublicApiService {
  _StoresApi() : super();

  final requests = <_StoreRequest>[];

  @override
  Future<ApiEnvelope<List<Category>>> fetchCategories() async =>
      const ApiEnvelope(data: []);

  @override
  Future<ApiEnvelope<PaginatedResult<PublicStoreSummary>>> fetchStores({
    String? q,
    String? categoryId,
    String? cityId,
    String? areaId,
    int? hasOfferMinDiscount,
    bool? hasActiveOffers,
    bool? featured,
    double? lat,
    double? lng,
    int? page,
    int? limit,
  }) async {
    requests.add(_StoreRequest(lat: lat, lng: lng));
    return const ApiEnvelope(
      data: PaginatedResult(
        items: [
          PublicStoreSummary(
            id: 'nearby-store',
            nameAr: 'متجر قريب',
            address: 'طرابلس',
            activeOfferCount: 1,
            nearestBranchId: 'nearby-branch',
            distanceKm: 1.2,
          ),
        ],
        pagination: PageInfo(total: 1),
      ),
    );
  }
}

class _StoreRequest {
  const _StoreRequest({this.lat, this.lng});

  final double? lat;
  final double? lng;
}

class _FakeGateway implements UserLocationGateway {
  const _FakeGateway({
    this.serviceEnabled = true,
    this.permission = UserLocationPermission.granted,
    this.position = const UserLocationPosition(latitude: 0, longitude: 0),
  });

  final bool serviceEnabled;
  final UserLocationPermission permission;
  final UserLocationPosition position;

  @override
  Future<UserLocationPermission> checkPermission() async => permission;

  @override
  Future<UserLocationPosition> getCurrentPosition() async => position;

  @override
  Future<bool> isServiceEnabled() async => serviceEnabled;

  @override
  Future<UserLocationPermission> requestPermission() async => permission;
}
