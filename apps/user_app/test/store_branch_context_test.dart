import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/api/public_browsing_adapters.dart';
import 'package:affario_user_app/core/widgets/store_card.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  PublicStoreSummary summary(Map<String, Object?> values) =>
      PublicStoreSummary.fromJson({
        'id': 'store',
        'nameAr': 'متجر القمر المضيء للمنتجات المتنوعة',
        'address': 'تاجوراء',
        'branchCount': 3,
        'activeOfferCount': 2,
        ...values,
      });

  test('summary adapter prefers matched Area context over generic address', () {
    final store = storeSummaryToMock(summary({
      'matchedBranchId': 'area-branch',
      'matchedBranchAreaName': 'حي الأندلس',
    }));

    expect(store.area, 'حي الأندلس');
  });

  test(
      'summary adapter prefers nearest branch context over matched and generic context',
      () {
    final store = storeSummaryToMock(summary({
      'matchedBranchAreaName': 'حي الأندلس',
      'nearestBranchId': 'nearby-branch',
      'nearestBranchAreaName': 'سوق الجمعة',
      'distanceKm': 1.2,
    }));

    expect(store.area, 'سوق الجمعة');
    expect(store.distanceKm, 1.2);
  });

  test('summary adapter preserves normal generic Store context', () {
    expect(storeSummaryToMock(summary({})).area, 'تاجوراء');
  });

  testWidgets('narrow Nearby StoreCard retains distance and branch context',
      (tester) async {
    final store = storeSummaryToMock(summary({
      'nearestBranchId': 'nearby-branch',
      'nearestBranchAreaName': 'سوق الجمعة',
      'distanceKm': 1.2,
    }));
    await tester.pumpWidget(MaterialApp(
      home: Scaffold(
        body: SizedBox(
          width: 320,
          child: StoreCard(store: store, showDistance: true),
        ),
      ),
    ));

    expect(find.textContaining('سوق الجمعة'), findsOneWidget);
    expect(find.text('حوالي 1.2 كم'), findsOneWidget);
    expect(find.textContaining('3 فروع'), findsOneWidget);
    expect(find.textContaining('2 عروض نشطة'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
