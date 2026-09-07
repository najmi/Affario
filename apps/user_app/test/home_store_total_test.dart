import 'package:affario_user_app/core/api/api_client.dart';
import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/api/public_api_service.dart';
import 'package:affario_user_app/features/home/home_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('PublicHomeResponse retains an optional backend stores total', () {
    expect(
      PublicHomeResponse.fromJson(const {'storesTotal': 26}).storesTotal,
      26,
    );
    expect(PublicHomeResponse.fromJson(const {}).storesTotal, isNull);
  });

  testWidgets(
      'Normal Home displays the backend stores total, not preview length',
      (tester) async {
    final api = _HomeStoreTotalApi();

    await tester.pumpWidget(
      MaterialApp(home: Scaffold(body: HomeScreen(publicApiService: api))),
    );
    await tester.pump(const Duration(milliseconds: 50));
    await tester.pump(const Duration(milliseconds: 50));

    expect(find.text('متاجر على أفاريو (26)'), findsOneWidget);
    expect(api.fetchStoresCalls, 0);
  });
}

class _HomeStoreTotalApi extends PublicApiService {
  _HomeStoreTotalApi();

  int fetchStoresCalls = 0;

  @override
  Future<ApiEnvelope<List<Category>>> fetchCategories() async =>
      const ApiEnvelope(data: []);

  @override
  Future<ApiEnvelope<PublicHomeResponse>> fetchHome({
    String? cityId,
    String? areaId,
  }) async =>
      const ApiEnvelope(
        data: PublicHomeResponse(
          storesTotal: 26,
          stores: [
            PublicStoreSummary(
              id: 'home-store-preview',
              nameAr: 'متجر المعاينة',
              activeOfferCount: 1,
            ),
          ],
        ),
      );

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
  }) async =>
      const ApiEnvelope(
        data: PaginatedResult(items: [], pagination: PageInfo()),
      );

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
    fetchStoresCalls++;
    return const ApiEnvelope(
      data: PaginatedResult(items: [], pagination: PageInfo()),
    );
  }
}
