import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/features/deals/deal_details_sheet.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('valid destination shows one wired primary directions CTA',
      (tester) async {
    final deal = _deal(id: 'with-destination', hasDestination: true);

    await tester.pumpWidget(_sheet(deal, height: 1200));

    final primary =
        find.byKey(const ValueKey('offer-directions-primary-with-destination'));
    expect(primary, findsOneWidget);
    expect(tester.widget<FilledButton>(primary).onPressed, isNotNull);
    expect(
      find.text(
          '\u0627\u0644\u0627\u062a\u062c\u0627\u0647 \u0625\u0644\u0649 \u0627\u0644\u0645\u062a\u062c\u0631'),
      findsOneWidget,
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets('missing destination does not expose a directions action',
      (tester) async {
    await tester.pumpWidget(_sheet(_deal(id: 'without-destination')));

    expect(
      find.byKey(
          const ValueKey('offer-directions-primary-without-destination')),
      findsNothing,
    );
    expect(
      find.text(
          '\u0627\u0644\u0627\u062a\u062c\u0627\u0647 \u0625\u0644\u0649 \u0627\u0644\u0645\u062a\u062c\u0631'),
      findsNothing,
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets('paused offers show their public notice without directions',
      (tester) async {
    final deal = _deal(
      id: 'paused',
      hasDestination: true,
      status: 'paused',
      pauseReason: 'BACK_SOON',
    );

    await tester.pumpWidget(_sheet(deal));

    expect(find.text('هذا العرض غير متاح حاليًا'), findsOneWidget);
    expect(find.text('متوقف مؤقتًا من قبل المتجر'), findsOneWidget);
    expect(find.text('سيعود هذا العرض قريبًا.'), findsOneWidget);
    expect(
      find.byKey(const ValueKey('offer-directions-primary-paused')),
      findsNothing,
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets('does not expose direct-call or placeholder-list actions',
      (tester) async {
    final deal = _deal(id: 'secondary-actions', hasDestination: true);

    await tester.pumpWidget(_sheet(deal, height: 1200));

    expect(find.text('\u0627\u062a\u0635\u0627\u0644'), findsNothing);
    expect(
        find.text(
            '\u0623\u0636\u0641 \u0644\u0642\u0627\u0626\u0645\u062a\u064a'),
        findsNothing);
    expect(
      find.byKey(const ValueKey('offer-store-details-secondary-actions')),
      findsOneWidget,
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets('does not infer WhatsApp from a normal store phone',
      (tester) async {
    final deal = _deal(
      id: 'phone-only',
      hasDestination: true,
      hasWhatsApp: false,
    );

    await tester.pumpWidget(_sheet(deal));

    expect(find.text('\u0648\u0627\u062a\u0633\u0627\u0628'), findsNothing);
    expect(find.text('\u0627\u062a\u0635\u0627\u0644'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('keeps the decision facts and availability note visible',
      (tester) async {
    final deal = _deal(id: 'compact-facts', hasDestination: true);

    await tester.pumpWidget(_sheet(deal));

    expect(find.text(deal.title), findsOneWidget);
    expect(find.text(deal.storeName), findsOneWidget);
    expect(find.text(deal.endsIn), findsOneWidget);
    expect(find.text(deal.area), findsOneWidget);
    expect(find.text(deal.category), findsOneWidget);
    expect(find.text(deal.availabilityNote), findsOneWidget);
    expect(
      find.byKey(const ValueKey('offer-directions-primary-compact-facts')),
      findsOneWidget,
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets(
      'explains branch-scoped offer applicability without changing directions',
      (tester) async {
    await tester.pumpWidget(
      _sheet(
        MockDeal(
          id: 'branch-scope',
          title: 'عرض فرع',
          storeName: 'متجر اختباري',
          category: 'مطاعم',
          area: 'طرابلس',
          discountLabel: '20%',
          endsIn: 'يوماً',
          availabilityNote: 'متاح',
          branchScopedBranchId: 'branch-scope',
          offerBranchName: 'فرع الأندلس',
          offerBranchAddress: 'حي الأندلس',
          navigationBranchId: 'branch-scope',
          navigationLatitude: 32.8872,
          navigationLongitude: 13.1913,
        ),
      ),
    );

    expect(find.text('متوفر في فرع: فرع الأندلس • حي الأندلس'), findsOneWidget);
    expect(find.text('الاتجاه إلى فرع العرض'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('uses conservative wording for store-scoped offers',
      (tester) async {
    await tester.pumpWidget(
      _sheet(
        MockDeal(
          id: 'store-scope',
          title: 'عرض المتجر',
          storeName: 'متجر اختباري',
          category: 'مطاعم',
          area: 'طرابلس',
          discountLabel: '20%',
          endsIn: 'يوماً',
          availabilityNote: 'متاح',
          isStoreScoped: true,
        ),
      ),
    );

    expect(find.text('متوفر لدى المتجر'), findsOneWidget);
    expect(find.text('متوفر في فروع المتجر'), findsNothing);
    expect(tester.takeException(), isNull);
  });
}

Widget _sheet(MockDeal deal, {double height = 760}) {
  return MaterialApp(
    home: Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        body: SizedBox(
          width: 320,
          height: height,
          child: DealDetailsSheet(deal: deal),
        ),
      ),
    ),
  );
}

MockDeal _deal({
  required String id,
  bool hasDestination = false,
  bool hasWhatsApp = true,
  String? status,
  String? pauseReason,
}) {
  return MockDeal(
    id: id,
    title: '\u0639\u0631\u0636 \u0627\u062e\u062a\u0628\u0627\u0631\u064a',
    storeName:
        '\u0645\u062a\u062c\u0631 \u0627\u062e\u062a\u0628\u0627\u0631\u064a',
    category: '\u0645\u0637\u0627\u0639\u0645',
    area: '\u0642\u0631\u0642\u0627\u0631\u0634',
    discountLabel: '20%',
    endsIn: '\u064a\u0648\u0645\u0627\u064b',
    availabilityNote: '\u0645\u062a\u0627\u062d',
    status: status,
    pauseReason: pauseReason,
    storeId: 'store-$id',
    storePhone: '0912345678',
    storeWhatsApp: hasWhatsApp ? '0912345678' : null,
    navigationBranchId: hasDestination ? 'branch-$id' : null,
    navigationLatitude: hasDestination ? 32.8872 : null,
    navigationLongitude: hasDestination ? 13.1913 : null,
  );
}
