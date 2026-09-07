import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/core/widgets/deal_card.dart';
import 'package:affario_user_app/core/widgets/home_deal_card.dart';
import 'package:affario_user_app/core/widgets/store_card.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('Home card places Nearby distance and directions in its footer',
      (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: SizedBox(
          width: 160,
          child: HomeDealCard(
            deal: _deal(
              id: 'nearby',
              distanceKm: 1.2,
              withDestination: true,
            ),
            showDistance: true,
          ),
        ),
      ),
    );

    expect(
      find.byKey(const ValueKey('home-offer-footer-nearby')),
      findsOneWidget,
    );
    expect(find.text('الاتجاه'), findsOneWidget);
    expect(find.text('≈ 1.2 كم'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Home card keeps a long Nearby footer on one bounded row',
      (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: SizedBox(
          width: 148,
          child: HomeDealCard(
            deal: _deal(
              id: 'long-nearby',
              distanceKm: 20.7,
              withDestination: true,
            ),
            showDistance: true,
          ),
        ),
      ),
    );

    expect(
      find.byKey(const ValueKey('home-offer-footer-long-nearby')),
      findsOneWidget,
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets('reusable DealCard keeps directions in a compact footer',
      (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: SizedBox(
          width: 280,
          child: DealCard(
            deal: _deal(
              id: 'list',
              distanceKm: 2.5,
              withDestination: true,
            ),
            showDistance: true,
          ),
        ),
      ),
    );

    expect(
      find.byKey(const ValueKey('offer-card-footer-list')),
      findsOneWidget,
    );
    expect(find.text('الاتجاه'), findsOneWidget);
    expect(find.text('حوالي 2.5 كم'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('offer without destination has no directions action',
      (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: SizedBox(
          width: 160,
          child: HomeDealCard(deal: _deal(id: 'none')),
        ),
      ),
    );

    expect(find.text('الاتجاه'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('StoreCard shows truthful Nearby distance only when requested',
      (tester) async {
    const store = MockStore(
      id: 'store-nearby',
      name: 'متجر قريب',
      category: 'إلكترونيات',
      area: 'حي الأندلس',
      branches: 1,
      hasActiveDeals: true,
      activeOfferCount: 3,
      distanceKm: 5.3,
    );

    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(body: StoreCard(store: store, showDistance: true)),
      ),
    );

    expect(find.text('حوالي 5.3 كم'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

}

MockDeal _deal({
  required String id,
  double? distanceKm,
  bool withDestination = false,
}) {
  return MockDeal(
    id: id,
    title: 'عرض بعنوان طويل لاختبار عدم تجاوز البطاقة',
    storeName: 'متجر Affario',
    category: 'مطاعم',
    area: 'قرقارش',
    discountLabel: '20%',
    endsIn: '13 أيام',
    availabilityNote: 'متاح',
    distanceKm: distanceKm,
    navigationBranchId: withDestination ? 'branch-$id' : null,
    navigationLatitude: withDestination ? 32.8872 : null,
    navigationLongitude: withDestination ? 13.1913 : null,
  );
}
