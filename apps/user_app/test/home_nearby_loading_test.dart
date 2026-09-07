import 'dart:async';

import 'package:affario_user_app/core/api/api_client.dart';
import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/api/public_api_service.dart';
import 'package:affario_user_app/core/location/user_location_service.dart';
import 'package:affario_user_app/core/state/near_me_state.dart';
import 'package:affario_user_app/features/home/home_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  tearDown(() {
    NearMeState.instance
      ..clear()
      ..setCategory();
  });

  testWidgets('Home does not expose the hidden Popular sort', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: HomeScreen(
            publicApiService: _HomeNearbyApi(),
            userLocationService: UserLocationService(
              gateway: _CountingLocationGateway(),
            ),
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump();

    expect(find.text('الأكثر شيوعاً'), findsNothing);
    expect(find.text('الأعلى خصماً'), findsOneWidget);
    expect(find.text('الأقرب انتهاءً'), findsOneWidget);
  });

  testWidgets('normal sort retains cards while its request is pending',
      (tester) async {
    final api = _HomeNearbyApi();
    await tester.pumpWidget(
      MaterialApp(home: Scaffold(body: HomeScreen(publicApiService: api))),
    );
    await tester.pump();
    await tester.pump();

    expect(find.byKey(const ValueKey('home-main-offer-retained-offer')),
        findsOneWidget);
    api.deferNormalOffers = true;
    await tester.tap(find.text(
        '\u0627\u0644\u0623\u0639\u0644\u0649 \u062e\u0635\u0645\u0627\u064b'));
    await tester.pump();

    expect(find.byKey(const ValueKey('home-main-offer-retained-offer')),
        findsOneWidget);
    expect(find.byKey(const ValueKey('home-refresh-progress')), findsOneWidget);
    api.completeDeferredNormalOffers();
    await tester.pump();
  });

  testWidgets('Default Main stays visible after an explicit sort commits',
      (tester) async {
    final api = _HomeNearbyApi()..normalOffers = _defaultMainOffers;
    await tester.pumpWidget(
      MaterialApp(home: Scaffold(body: HomeScreen(publicApiService: api))),
    );
    await tester.pump();
    await tester.pump();

    expect(find.byKey(const ValueKey('home-main-offer-default-4')),
        findsOneWidget);

    api.deferNormalOffers = true;
    await tester.tap(find.text('الأعلى خصماً'));
    await tester.pump();
    expect(find.byKey(const ValueKey('home-main-offer-default-4')),
        findsOneWidget);

    api.completeDeferredNormalOffers(_explicitSortedOffers);
    await tester.pump();
    expect(find.byKey(const ValueKey('home-main-offer-default-3')),
        findsOneWidget);
    expect(
        find.byKey(const ValueKey('home-main-offer-default-4')), findsNothing);

    await tester.tap(find.text('الأعلى خصماً'));
    await tester.pump();

    expect(find.byKey(const ValueKey('home-main-offer-default-4')),
        findsOneWidget);
  });

  testWidgets('Main rows retain normal decision facts and Nearby route facts',
      (tester) async {
    await tester.binding.setSurfaceSize(const Size(390, 844));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    final api = _HomeNearbyApi();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: HomeScreen(
            publicApiService: api,
            userLocationService: UserLocationService(
              gateway: _CountingLocationGateway(),
            ),
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump();

    final normalMainRow =
        find.byKey(const ValueKey('home-main-offer-retained-offer'));
    expect(normalMainRow, findsOneWidget);
    expect(
      find.descendant(of: normalMainRow, matching: find.text('Retained offer')),
      findsOneWidget,
    );
    expect(
      find.descendant(of: normalMainRow, matching: find.text('Retained store')),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: normalMainRow,
        matching: find.text('Tripoli / Andalus'),
      ),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: normalMainRow,
        matching: find.text(
            '\u064a\u0646\u062a\u0647\u064a \u0644\u0627\u062d\u0642\u0627\u064b'),
      ),
      findsOneWidget,
    );

    await tester.tap(find.text('قريب منك'));
    await tester.pump();
    await tester.pump();

    expect(tester.takeException(), isNull);
    expect(find.byType(IntrinsicHeight), findsNothing);
    expect(
      find.descendant(
        of: find.byKey(
          const ValueKey('home-main-offer-nearby-retained-offer'),
        ),
        matching: find.text(_nearbyLongTitle),
      ),
      findsOneWidget,
    );
    final heroDirections = find.descendant(
      of: find.byKey(const ValueKey('home-hero-offers')),
      matching:
          find.byKey(const ValueKey('offer-directions-nearby-retained-offer')),
    );
    expect(heroDirections, findsOneWidget);
    expect(tester.widget<TextButton>(heroDirections).onPressed, isNotNull);
    expect(
      find.descendant(
        of: find.byKey(
          const ValueKey('home-main-offer-nearby-retained-offer'),
        ),
        matching: find.text('≈ 5.5 كم'),
      ),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: find.byKey(
          const ValueKey('home-main-offer-nearby-retained-offer'),
        ),
        matching: find
            .byKey(const ValueKey('offer-directions-nearby-retained-offer')),
      ),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: find.byKey(
          const ValueKey('home-main-offer-nearby-retained-offer'),
        ),
        matching: find.text(
            '\u064a\u0646\u062a\u0647\u064a \u0644\u0627\u062d\u0642\u0627\u064b'),
      ),
      findsOneWidget,
    );

    await tester.scrollUntilVisible(
      find.text(_nearbyStoreLongName),
      300,
      scrollable: find.byType(Scrollable).first,
    );

    expect(tester.takeException(), isNull);
    expect(find.text(_nearbyStoreLongName), findsOneWidget);
    expect(find.textContaining(_nearbyStoreCategory), findsOneWidget);
    expect(find.text('≈ 5.5 كم'), findsWidgets);
    expect(find.text('3 عروض'), findsOneWidget);

    for (final width in [320.0, 360.0, 390.0, 412.0]) {
      await tester.binding.setSurfaceSize(Size(width, 844));
      await tester.pump();
      expect(tester.takeException(), isNull, reason: 'width: $width');
      expect(find.text(_nearbyStoreLongName), findsOneWidget);
      expect(
        find.descendant(
          of: find.byKey(const ValueKey('home-hero-offers')),
          matching: find.text('≈ 5.5 كم'),
        ),
        findsOneWidget,
      );
      expect(heroDirections, findsOneWidget);
    }
  });

  testWidgets('an obsolete normal sort response cannot replace default Main',
      (tester) async {
    final api = _HomeNearbyApi();
    await tester.pumpWidget(
      MaterialApp(home: Scaffold(body: HomeScreen(publicApiService: api))),
    );
    await tester.pump();
    await tester.pump();

    api.deferNormalOffers = true;
    await tester.tap(find.text('الأعلى خصماً'));
    await tester.pump();
    await tester.tap(find.text('الأعلى خصماً'));
    await tester.pump();
    api.completeDeferredNormalOffers(_sortedNormalOffers);
    await tester.pump();

    expect(find.byKey(const ValueKey('home-main-offer-retained-offer')),
        findsOneWidget);
    expect(find.byKey(const ValueKey('home-main-offer-sorted-offer')),
        findsNothing);
  });

  testWidgets('one Nearby tap acquires a position and loads Nearby once',
      (tester) async {
    final api = _HomeNearbyApi();
    final gateway = _CountingLocationGateway();

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: HomeScreen(
            publicApiService: api,
            userLocationService: UserLocationService(gateway: gateway),
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump();

    await tester.tap(find.text('قريب منك'));
    await tester.pump();
    await tester.pump();

    expect(gateway.currentPositionCalls, 1);
    expect(api.offerRequests.where((request) => request.nearby), hasLength(1));
    expect(
      find.byKey(const ValueKey('home-main-offer-nearby-retained-offer')),
      findsOneWidget,
    );
  });

  testWidgets('rapid Nearby taps share one in-flight location activation',
      (tester) async {
    final api = _HomeNearbyApi();
    final gateway = _DeferredLocationGateway();

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: HomeScreen(
            publicApiService: api,
            userLocationService: UserLocationService(gateway: gateway),
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump();

    await tester.tap(find.text('قريب منك'));
    await tester.tap(find.text('قريب منك'));
    await tester.pump();

    expect(gateway.currentPositionCalls, 1);
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    expect(find.text('جارٍ تحديد موقعك...'), findsOneWidget);
    expect(
      tester
          .widget<InkWell>(find.byKey(const ValueKey('home-nearby-control')))
          .onTap,
      isNull,
    );

    gateway.completePosition();
    await tester.pump();
    await tester.pump();

    expect(api.offerRequests.where((request) => request.nearby), hasLength(1));
    expect(
      find.byKey(const ValueKey('home-main-offer-nearby-retained-offer')),
      findsOneWidget,
    );
  });

  testWidgets('Nearby store total is part of the section heading',
      (tester) async {
    final api = _HomeNearbyApi();

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: HomeScreen(
            publicApiService: api,
            userLocationService: UserLocationService(
              gateway: _CountingLocationGateway(),
            ),
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump();

    await tester.tap(find.text('قريب منك'));
    await tester.pump();
    await tester.pump();

    await tester.scrollUntilVisible(
      find.textContaining('قريبة منك (12)'),
      300,
      scrollable: find.byType(Scrollable).first,
    );

    expect(find.textContaining('قريبة منك (12)'), findsOneWidget);
    expect(find.text('عرض الكل (12)'), findsNothing);
    expect(find.text('عرض الكل'), findsOneWidget);
  });

  for (final sort in const [
    (
      '\u0627\u0644\u0623\u0639\u0644\u0649 \u062e\u0635\u0645\u0627\u064b',
      'highest_discount'
    ),
    (
      '\u0627\u0644\u0623\u0642\u0631\u0628 \u0627\u0646\u062a\u0647\u0627\u0621\u064b',
      'ending_soon'
    ),
  ]) {
    testWidgets('Nearby sort ${sort.$2} does not resolve location',
        (tester) async {
      final api = _HomeNearbyApi();
      final gateway = _CountingLocationGateway();

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: HomeScreen(
              publicApiService: api,
              userLocationService: UserLocationService(gateway: gateway),
            ),
          ),
        ),
      );
      await tester.pump();
      await tester.pump();

      await tester
          .tap(find.text('\u0642\u0631\u064a\u0628 \u0645\u0646\u0643'));
      await tester.pump();
      await tester.pump();

      final lookupCalls = gateway.currentPositionCalls;
      final availabilityChecks = gateway.checkPermissionCalls;
      api.deferNearbyOffers = true;

      await tester.tap(find.text(sort.$1));
      await tester.pump();

      expect(
          find.text(
              '\u062c\u0627\u0631\u064d \u062a\u062d\u062f\u064a\u062f \u0645\u0648\u0642\u0639\u0643...'),
          findsNothing);
      expect(find.text('\u0642\u0631\u064a\u0628 \u0645\u0646\u0643'),
          findsOneWidget);
      expect(
          find.byKey(const ValueKey('home-refresh-progress')), findsOneWidget);
      expect(gateway.currentPositionCalls, lookupCalls);
      expect(gateway.checkPermissionCalls, availabilityChecks);
      expect(api.offerRequests.last, (nearby: true, sort: sort.$2));

      api.completeDeferredNearbyOffers();
      await tester.pump();
    });
  }
}

class _HomeNearbyApi extends PublicApiService {
  _HomeNearbyApi();

  final offerRequests = <({bool nearby, String? sort})>[];
  ApiEnvelope<PaginatedResult<PublicOffer>> normalOffers = _normalOffers;
  bool deferNearbyOffers = false;
  bool deferNormalOffers = false;
  Completer<ApiEnvelope<PaginatedResult<PublicOffer>>>? _deferredOffers;
  Completer<ApiEnvelope<PaginatedResult<PublicOffer>>>? _deferredNormalOffers;

  @override
  Future<ApiEnvelope<List<Category>>> fetchCategories() async =>
      const ApiEnvelope(data: []);

  @override
  Future<ApiEnvelope<PublicHomeResponse>> fetchHome({
    String? cityId,
    String? areaId,
  }) async =>
      const ApiEnvelope(data: PublicHomeResponse());

  @override
  Future<ApiEnvelope<PaginatedResult<PublicOffer>>> fetchOffers({
    String? q,
    String? categoryId,
    String? subcategoryId,
    String? storeId,
    String? cityId,
    String? areaId,
    String? branchId,
    int? minDiscount,
    bool? createdToday,
    bool? endingToday,
    DateTime? dayStartUtc,
    DateTime? dayEndUtc,
    bool? nearby,
    double? lat,
    double? lng,
    int? page,
    int? limit,
    String? sort,
  }) {
    final isNearby = nearby == true;
    offerRequests.add((nearby: isNearby, sort: sort));
    if (isNearby && deferNearbyOffers) {
      return (_deferredOffers ??= Completer()).future;
    }
    if (!isNearby && deferNormalOffers) {
      return (_deferredNormalOffers ??= Completer()).future;
    }
    return Future.value(isNearby ? _nearbyOffers : normalOffers);
  }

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
  }) async =>
      ApiEnvelope(
        data: PaginatedResult(
          items: lat == null
              ? const []
              : const [
                  PublicStoreSummary(
                    id: 'nearby-store',
                    nameAr: _nearbyStoreLongName,
                    category: PublicCategorySummary(
                      id: 'nearby-store-category',
                      nameAr: _nearbyStoreCategory,
                    ),
                    distanceKm: 5.5,
                    activeOfferCount: 3,
                  ),
                ],
          pagination: const PageInfo(total: 12),
        ),
      );

  void completeDeferredNearbyOffers() {
    _deferredOffers?.complete(_nearbyOffers);
    _deferredOffers = null;
  }

  void completeDeferredNormalOffers(
      [ApiEnvelope<PaginatedResult<PublicOffer>> response = _normalOffers]) {
    _deferredNormalOffers?.complete(response);
    _deferredNormalOffers = null;
  }
}

const _emptyOffers = ApiEnvelope<PaginatedResult<PublicOffer>>(
  data: PaginatedResult(items: [], pagination: PageInfo()),
);

const _nearbyOffers = ApiEnvelope<PaginatedResult<PublicOffer>>(
  data: PaginatedResult(
    items: [
      PublicOffer(
        id: 'nearby-retained-offer',
        title: _nearbyLongTitle,
        store: PublicStoreSummary(
          id: 'nearby-store',
          nameAr: '\u0645\u062a\u062c\u0631 \u0642\u0631\u064a\u0628',
        ),
        category: PublicCategorySummary(
          id: 'nearby-category',
          nameAr: '\u0645\u0637\u0627\u0639\u0645',
        ),
        displayDiscountLabel: '20%',
        endDate: '2099-12-31',
        branch: PublicBranchSummary(
          id: 'nearby-branch',
          name: 'Nearby branch',
          address: 'Tripoli / Andalus',
          latitude: 32.8872,
          longitude: 13.1913,
        ),
        distanceKm: 5.5,
        navigationBranchId: 'nearby-branch',
        navigationLatitude: 32.8872,
        navigationLongitude: 13.1913,
        availabilityNote: '\u0645\u062a\u0627\u062d',
      ),
    ],
    pagination: PageInfo(total: 1),
  ),
);

const _nearbyLongTitle =
    '\u0639\u0631\u0636 \u0642\u0631\u064a\u0628 \u0645\u0645\u064a\u0632 \u0644\u062e\u062f\u0645\u0627\u062a \u0627\u0644\u0645\u0646\u0632\u0644 \u0648\u0627\u0644\u0639\u0627\u0626\u0644\u0629';

const _nearbyStoreLongName =
    '\u0645\u062a\u062c\u0631 \u0642\u0631\u064a\u0628 \u0644\u0645\u0633\u062a\u0644\u0632\u0645\u0627\u062a \u0627\u0644\u0645\u0646\u0632\u0644 \u0648\u0627\u0644\u0639\u0627\u0626\u0644\u0629';
const _nearbyStoreCategory =
    '\u0645\u0633\u062a\u0644\u0632\u0645\u0627\u062a \u0645\u0646\u0632\u0644\u064a\u0629 \u0648\u0639\u0627\u0626\u0644\u064a\u0629';

const _normalOffers = ApiEnvelope<PaginatedResult<PublicOffer>>(
  data: PaginatedResult(
    items: [
      PublicOffer(
        id: 'retained-offer',
        title: 'Retained offer',
        store: PublicStoreSummary(
          id: 'retained-store',
          nameAr: 'Retained store',
        ),
        category: PublicCategorySummary(
          id: 'retained-category',
          nameAr: 'Restaurants',
        ),
        displayDiscountLabel: '20%',
        endDate: '2099-12-31',
        branch: PublicBranchSummary(
          id: 'retained-branch',
          name: 'Retained branch',
          address: 'Tripoli / Andalus',
        ),
        availabilityNote: 'Available',
      ),
    ],
    pagination: PageInfo(total: 1),
  ),
);

const _defaultMainOffers = ApiEnvelope<PaginatedResult<PublicOffer>>(
  data: PaginatedResult(
    items: [
      PublicOffer(id: 'default-1', title: 'Default 1'),
      PublicOffer(id: 'default-2', title: 'Default 2'),
      PublicOffer(id: 'default-3', title: 'Default 3'),
      PublicOffer(id: 'default-4', title: 'Default 4'),
      PublicOffer(id: 'default-5', title: 'Default 5'),
      PublicOffer(id: 'default-6', title: 'Default 6'),
      PublicOffer(id: 'default-7', title: 'Default 7'),
    ],
    pagination: PageInfo(total: 7),
  ),
);

const _explicitSortedOffers = ApiEnvelope<PaginatedResult<PublicOffer>>(
  data: PaginatedResult(
    items: [
      PublicOffer(id: 'default-3', title: 'Default 3'),
      PublicOffer(id: 'default-1', title: 'Default 1'),
      PublicOffer(id: 'default-2', title: 'Default 2'),
    ],
    pagination: PageInfo(total: 7),
  ),
);

const _sortedNormalOffers = ApiEnvelope<PaginatedResult<PublicOffer>>(
  data: PaginatedResult(
    items: [
      PublicOffer(
        id: 'sorted-offer',
        title: 'Sorted offer',
        store: PublicStoreSummary(id: 'sorted-store', nameAr: 'Sorted store'),
        category: PublicCategorySummary(
          id: 'sorted-category',
          nameAr: 'Restaurants',
        ),
        displayDiscountLabel: '80%',
        availabilityNote: 'Available',
      ),
    ],
    pagination: PageInfo(total: 1),
  ),
);

class _CountingLocationGateway implements UserLocationGateway {
  int checkPermissionCalls = 0;
  int currentPositionCalls = 0;

  @override
  Future<bool> isServiceEnabled() async => true;

  @override
  Future<UserLocationPermission> checkPermission() async {
    checkPermissionCalls += 1;
    return UserLocationPermission.granted;
  }

  @override
  Future<UserLocationPermission> requestPermission() async =>
      UserLocationPermission.granted;

  @override
  Future<UserLocationPosition> getCurrentPosition() async {
    currentPositionCalls += 1;
    return const UserLocationPosition(latitude: 32.8872, longitude: 13.1913);
  }
}

class _DeferredLocationGateway implements UserLocationGateway {
  final _position = Completer<UserLocationPosition>();
  int currentPositionCalls = 0;

  @override
  Future<bool> isServiceEnabled() async => true;

  @override
  Future<UserLocationPermission> checkPermission() async =>
      UserLocationPermission.granted;

  @override
  Future<UserLocationPosition> getCurrentPosition() {
    currentPositionCalls += 1;
    return _position.future;
  }

  @override
  Future<UserLocationPermission> requestPermission() async =>
      UserLocationPermission.granted;

  void completePosition() {
    _position.complete(
      const UserLocationPosition(latitude: 32.8872, longitude: 13.1913),
    );
  }
}
