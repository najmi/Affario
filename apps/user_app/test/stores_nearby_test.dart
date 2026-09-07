import 'dart:async';

import 'package:affario_user_app/core/api/api_client.dart';
import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/api/public_api_service.dart';
import 'package:affario_user_app/core/location/user_location_service.dart';
import 'package:affario_user_app/core/state/near_me_state.dart';
import 'package:affario_user_app/core/state/selected_city_state.dart';
import 'package:affario_user_app/features/stores/stores_list_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  setUp(() {
    SelectedCityState.instance.setCatalogForTesting(const [
      PublicCity(
        id: 'tripoli',
        name: 'طرابلس',
        areas: [PublicArea(id: 'area-andalus', name: 'حي الأندلس')],
      ),
    ]);
  });

  tearDown(() {
    NearMeState.instance.clear();
    NearMeState.instance.setCategory();
  });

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
    await _settleStores(tester);

    expect(api.requests.single.lat, isNull);
    expect(api.requests.single.lng, isNull);

    await tester.tap(find.text('قريب منك'));
    await _settleStores(tester);

    expect(api.requests.last.lat, 32.8872);
    expect(api.requests.last.lng, 13.1913);
    expect(find.text('حوالي 1.2 كم'), findsOneWidget);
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
    await _settleStores(tester);
    await tester.tap(find.text('قريب منك'));
    await _settleStores(tester);
    await tester.tap(find.text('قريب منك'));
    await _settleStores(tester);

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
    await _settleStores(tester);
    await tester.tap(find.text('قريب منك'));
    await _settleStores(tester);

    expect(api.requests, hasLength(1));
    expect(find.text('متجر قريب'), findsOneWidget);
  });

  testWidgets('direct Stores visit reuses active session-wide Nearby context',
      (tester) async {
    NearMeState.instance.activate(latitude: 32.8872, longitude: 13.1913);
    final api = _StoresApi();

    await tester.pumpWidget(
      _app(
        api,
        UserLocationService(gateway: const _FakeGateway()),
      ),
    );
    await tester.pump();

    expect(api.requests.single.lat, 32.8872);
    expect(api.requests.single.lng, 13.1913);
  });

  testWidgets(
      'normal Store discovery does not expose the redundant offer filter',
      (tester) async {
    final api = _StoresApi();

    await tester.pumpWidget(
        _app(api, UserLocationService(gateway: const _FakeGateway())));
    await _settleStores(tester);

    expect(find.text('لديه عروض'), findsNothing);
    expect(api.requests.single.hasActiveOffers, isNull);
  });

  testWidgets('explicit Home handoff reuses session coordinates and category',
      (tester) async {
    NearMeState.instance
      ..setCategory(id: 'restaurants', label: 'مطاعم')
      ..activate(latitude: 32.8872, longitude: 13.1913);
    final api = _StoresApi();

    final key = GlobalKey<StoresListScreenState>();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: StoresListScreen(
            key: key,
            publicApiService: api,
            userLocationService: UserLocationService(
              gateway: const _FakeGateway(),
            ),
          ),
        ),
      ),
    );
    await tester.pump();

    key.currentState!.applyHomeNearbyContext(
      nearby: true,
      categoryId: 'restaurants',
      categoryLabel: 'مطاعم',
    );
    await tester.pump();

    expect(api.requests.last.categoryId, 'restaurants');
    expect(api.requests.last.lat, 32.8872);
    expect(api.requests.last.lng, 13.1913);
  });

  testWidgets('Home Nearby OFF makes the normal response authoritative',
      (tester) async {
    final api = _DelayedStoresApi();
    NearMeState.instance.activate(latitude: 32.8872, longitude: 13.1913);
    final key = GlobalKey<StoresListScreenState>();

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: StoresListScreen(
            key: key,
            publicApiService: api,
            userLocationService: UserLocationService(
              gateway: const _FakeGateway(),
            ),
          ),
        ),
      ),
    );
    await tester.pump();

    key.currentState!.applyHomeNearbyContext(nearby: true);
    await tester.pump();
    expect(api.requests.last.lat, 32.8872);

    NearMeState.instance.clear();
    key.currentState!.applyHomeNearbyContext(nearby: false);
    await tester.pump();
    expect(api.requests.last.lat, isNull);
    expect(api.requests.last.cityId, 'tripoli');
    expect(find.text('متجر عادي'), findsOneWidget);
    final normalRequestCount = api.requests.length;
    key.currentState!.applyHomeNearbyContext(nearby: false);
    await tester.pump();
    expect(api.requests, hasLength(normalRequestCount));
    await tester.tap(find.text('المنطقة'));
    await tester.pump();
    expect(find.text('حي الأندلس'), findsOneWidget);
    await tester.tap(find.text('حي الأندلس'));
    await tester.pump();

    api.nearbyResponse.complete(_nearbyStoreResponse());
    await tester.pump();

    expect(find.text('متجر عادي'), findsOneWidget);
    expect(find.text('متجر قريب متأخر'), findsNothing);
    expect(tester.takeException(), isNull);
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

Future<void> _settleStores(WidgetTester tester) async {
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 50));
  await tester.pump();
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
    requests.add(_StoreRequest(
      lat: lat,
      lng: lng,
      categoryId: categoryId,
      cityId: cityId,
      hasActiveOffers: hasActiveOffers,
    ));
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

class _DelayedStoresApi extends _StoresApi {
  final nearbyResponse =
      Completer<ApiEnvelope<PaginatedResult<PublicStoreSummary>>>();
  var _requestCount = 0;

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
  }) {
    requests.add(_StoreRequest(
      lat: lat,
      lng: lng,
      categoryId: categoryId,
      cityId: cityId,
      hasActiveOffers: hasActiveOffers,
    ));
    _requestCount += 1;
    if (lat != null) return nearbyResponse.future;
    if (_requestCount > 1) return Future.value(_normalStoreResponse());
    return Future.value(const ApiEnvelope(
      data: PaginatedResult(
        items: [
          PublicStoreSummary(
            id: 'initial-store',
            nameAr: 'متجر ابتدائي',
            activeOfferCount: 1,
          ),
        ],
        pagination: PageInfo(total: 1),
      ),
    ));
  }
}

ApiEnvelope<PaginatedResult<PublicStoreSummary>> _normalStoreResponse() {
  return const ApiEnvelope(
    data: PaginatedResult(
      items: [
        PublicStoreSummary(
          id: 'normal-store',
          nameAr: 'متجر عادي',
          activeOfferCount: 1,
        ),
      ],
      pagination: PageInfo(total: 1),
      facets: PublicFacets(
        areas: [
          PublicFacetOption(
            id: 'area-andalus',
            name: 'حي الأندلس',
            count: 1,
          ),
        ],
        areasTotal: 1,
      ),
    ),
  );
}

ApiEnvelope<PaginatedResult<PublicStoreSummary>> _nearbyStoreResponse() {
  return const ApiEnvelope(
    data: PaginatedResult(
      items: [
        PublicStoreSummary(
          id: 'nearby-store-delayed',
          nameAr: 'متجر قريب متأخر',
          activeOfferCount: 1,
          distanceKm: 1.2,
        ),
      ],
      pagination: PageInfo(total: 1),
    ),
  );
}

class _StoreRequest {
  const _StoreRequest({
    this.lat,
    this.lng,
    this.categoryId,
    this.cityId,
    this.hasActiveOffers,
  });

  final double? lat;
  final double? lng;
  final String? categoryId;
  final String? cityId;
  final bool? hasActiveOffers;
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
