import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/api/public_browsing_adapters.dart';
import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/core/widgets/store_card.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('public store summary preserves the active branch count for cards', () {
    final zero = storeSummaryToMock(PublicStoreSummary.fromJson({
      'id': 'zero',
      'nameAr': 'صفر',
      'branchCount': 0,
    }));
    final one = storeSummaryToMock(PublicStoreSummary.fromJson({
      'id': 'one',
      'nameAr': 'واحد',
      'branchCount': 1,
    }));
    final many = storeSummaryToMock(PublicStoreSummary.fromJson({
      'id': 'many',
      'nameAr': 'متعدد',
      'branchCount': 3,
      'distanceKm': 1.2,
    }));

    expect(zero.branches, 0);
    expect(one.branches, 1);
    expect(many.branches, 3);
    expect(many.distanceKm, 1.2);
  });

  testWidgets(
      'narrow nearby Store card keeps distance and branch count visible',
      (tester) async {
    const store = MockStore(
      id: 'many',
      name: 'متجر القمر المضيء للمنتجات المتنوعة',
      category: 'إلكترونيات',
      area: 'حي الأندلس',
      branches: 3,
      hasActiveDeals: true,
      activeOfferCount: 2,
      distanceKm: 1.2,
    );
    await tester.pumpWidget(const MaterialApp(
      home: Scaffold(
        body: SizedBox(
            width: 320, child: StoreCard(store: store, showDistance: true)),
      ),
    ));

    expect(find.textContaining('3 فروع'), findsOneWidget);
    expect(find.text('حوالي 1.2 كم'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
