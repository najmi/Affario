import 'package:affario_user_app/app/router/app_shell.dart';
import 'package:affario_user_app/core/api/api_client.dart';
import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/api/public_api_service.dart';
import 'package:affario_user_app/features/favorites/favorites_screen.dart';
import 'package:affario_user_app/features/home/home_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('discover banner invokes the Offers callback',
      (WidgetTester tester) async {
    var openedOffers = 0;
    await _pumpHome(tester, onOpenOffers: () => openedOffers += 1);

    const bannerKey = ValueKey('home-banner-discover');
    await _scrollToHomeBanner(tester, bannerKey);
    await tester.tap(find.byKey(bannerKey));
    expect(openedOffers, 1);
  });

  testWidgets('nearby banner stays on Home and shows its deferred message',
      (WidgetTester tester) async {
    var openedOffers = 0;
    var openedFavorites = 0;
    await _pumpHome(
      tester,
      initialBannerPage: 1,
      onOpenOffers: () => openedOffers += 1,
      onOpenFavorites: () => openedFavorites += 1,
    );

    expect(
      find.byKey(const ValueKey('home-banner-nearby')),
      findsOneWidget,
    );
    const bannerKey = ValueKey('home-banner-nearby');
    await _scrollToHomeBanner(tester, bannerKey);
    await tester.tap(find.byKey(bannerKey));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('ميزة العروض القريبة ستتوفر قريباً'), findsOneWidget);
    expect(openedOffers, 0);
    expect(openedFavorites, 0);
    expect(find.byType(HomeScreen), findsOneWidget);
  });

  testWidgets('favorites banner invokes the Favorites callback',
      (WidgetTester tester) async {
    var openedFavorites = 0;
    await _pumpHome(
      tester,
      initialBannerPage: 2,
      onOpenFavorites: () => openedFavorites += 1,
    );

    expect(
      find.byKey(const ValueKey('home-banner-favorites')),
      findsOneWidget,
    );
    const bannerKey = ValueKey('home-banner-favorites');
    await _scrollToHomeBanner(tester, bannerKey);
    await tester.tap(find.byKey(bannerKey));
    expect(openedFavorites, 1);
  });

  testWidgets('Favorites empty-state browse offers uses its tab callback',
      (WidgetTester tester) async {
    var openedOffers = 0;
    await tester.pumpWidget(MaterialApp(
      home: FavoritesScreen(onOpenOffersTab: () => openedOffers += 1),
    ));
    await tester.pump();
    await tester.tap(find.byType(OutlinedButton));
    expect(openedOffers, 1);
  });

  testWidgets('AppShell retains its IndexedStack and bottom navigation',
      (WidgetTester tester) async {
    await tester.pumpWidget(const MaterialApp(home: AppShell()));
    await tester.pump();
    expect(find.byType(IndexedStack), findsOneWidget);
    expect(find.byType(BottomNavigationBar), findsOneWidget);
  });
}

Future<void> _pumpHome(
  WidgetTester tester, {
  int initialBannerPage = 0,
  VoidCallback? onOpenOffers,
  VoidCallback? onOpenFavorites,
}) async {
  await tester.pumpWidget(
    MaterialApp(
      home: Scaffold(
        body: HomeScreen(
          key: UniqueKey(),
          initialBannerPage: initialBannerPage,
          onOpenOffersTab: onOpenOffers,
          onOpenFavoritesTab: onOpenFavorites,
          publicApiService: _HomeBannerApi(),
        ),
      ),
    ),
  );
  await tester.pump();
  await tester.pump();
}

Future<void> _scrollToHomeBanner(
  WidgetTester tester,
  ValueKey<String> bannerKey,
) async {
  await tester.ensureVisible(find.byKey(bannerKey));
  await tester.pump();
}

class _HomeBannerApi extends PublicApiService {
  _HomeBannerApi();

  static final _categories = [
    const Category(
        id: 'cafes', nameAr: 'مقاهي', slug: 'cafes', activeOffersCount: 1),
    const Category(
      id: 'restaurants',
      nameAr: 'مطاعم',
      slug: 'restaurants',
      activeOffersCount: 1,
    ),
    const Category(
        id: 'daily-shopping',
        nameAr: 'تسوق',
        slug: 'daily-shopping',
        activeOffersCount: 1),
    const Category(
        id: 'health-pharmacy',
        nameAr: 'صحة',
        slug: 'health-pharmacy',
        activeOffersCount: 1),
    const Category(
        id: 'beauty-care',
        nameAr: 'جمال',
        slug: 'beauty-care',
        activeOffersCount: 1),
    const Category(
        id: 'bakery-sweets',
        nameAr: 'حلويات',
        slug: 'bakery-sweets',
        activeOffersCount: 1),
    const Category(
        id: 'fashion', nameAr: 'أزياء', slug: 'fashion', activeOffersCount: 1),
    const Category(
        id: 'electronics',
        nameAr: 'إلكترونيات',
        slug: 'electronics',
        activeOffersCount: 1),
    const Category(
        id: 'mobile-computer',
        nameAr: 'موبايل',
        slug: 'mobile-computer',
        activeOffersCount: 1),
    const Category(
        id: 'home-appliances',
        nameAr: 'أجهزة',
        slug: 'home-appliances',
        activeOffersCount: 1),
    const Category(
        id: 'home', nameAr: 'للبيت', slug: 'home', activeOffersCount: 1),
    const Category(
        id: 'services',
        nameAr: 'خدمات',
        slug: 'services',
        activeOffersCount: 1),
    const Category(
        id: 'cars', nameAr: 'سيارات', slug: 'cars', activeOffersCount: 1),
    const Category(
        id: 'fitness', nameAr: 'رياضة', slug: 'fitness', activeOffersCount: 1),
    const Category(
        id: 'entertainment',
        nameAr: 'ترفيه',
        slug: 'entertainment',
        activeOffersCount: 1),
    const Category(
        id: 'education',
        nameAr: 'تعليم',
        slug: 'education',
        activeOffersCount: 1),
    const Category(
        id: 'pets', nameAr: 'حيوانات', slug: 'pets', activeOffersCount: 1),
  ];

  @override
  Future<ApiEnvelope<PublicHomeResponse>> fetchHome({
    String? cityId,
    String? areaId,
  }) async =>
      ApiEnvelope(data: PublicHomeResponse(categories: _categories));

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
    double? lat,
    double? lng,
    bool? nearby,
    int? page,
    int? limit,
    String? sort,
  }) async =>
      const ApiEnvelope(
        data: PaginatedResult(
          items: [],
          pagination: PageInfo(),
        ),
      );
}
