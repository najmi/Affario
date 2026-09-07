import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/widgets/filter_pill.dart';
import 'package:affario_user_app/features/deals/deals_list_screen.dart'
    as deals;
import 'package:affario_user_app/features/stores/stores_list_screen.dart'
    as stores;
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('Deals Area filter is enabled again when Nearby is inactive', () {
    expect(deals.dealsAreaFilterEnabled(nearbyActive: false), isTrue);
  });

  test('Deals Area filter follows shared Nearby state only', () {
    expect(deals.dealsAreaFilterEnabled(nearbyActive: false), isTrue);
    expect(deals.dealsAreaFilterEnabled(nearbyActive: true), isFalse);
    expect(deals.dealsAreaFilterEnabled(nearbyActive: false), isTrue);
  });

  test('Stores Area filter waits for the current normal-mode facets', () {
    expect(
      stores.storesAreaFilterEnabled(
        nearbyActive: true,
        normalAreaFacetsReady: false,
      ),
      isFalse,
    );
    expect(
      stores.storesAreaFilterEnabled(
        nearbyActive: false,
        normalAreaFacetsReady: false,
      ),
      isFalse,
    );
    expect(
      stores.storesAreaFilterEnabled(
        nearbyActive: false,
        normalAreaFacetsReady: true,
      ),
      isTrue,
    );
  });

  test('stores area recovery needs a positive alternate-area facet', () {
    const noAreas = [
      PublicFacetOption(id: 'current', name: 'الحالية', count: 0),
      PublicFacetOption(id: 'other', name: 'أخرى', count: 0),
    ];
    expect(
      stores.hasPositiveAlternateAreaFacet(
        noAreas,
        selectedAreaId: 'current',
      ),
      isFalse,
    );
    expect(
      stores.hasPositiveAlternateAreaFacet(
        const [
          PublicFacetOption(id: 'current', name: 'الحالية', count: 0),
          PublicFacetOption(id: 'other', name: 'أخرى', count: 1),
        ],
        selectedAreaId: 'current',
      ),
      isTrue,
    );
  });

  testWidgets('Deals Area control is disabled while Nearby is active',
      (tester) async {
    var tapped = false;
    await tester.pumpWidget(
      _filterContext(
        enabled: deals.dealsAreaFilterEnabled(nearbyActive: true),
        onTap: () => tapped = true,
      ),
    );

    final button = tester.widget<OutlinedButton>(
      find.widgetWithText(OutlinedButton, 'المنطقة'),
    );
    expect(button.onPressed, isNull);
    await tester.tap(find.text('المنطقة'));
    expect(tapped, isFalse);
    expect(find.text('اختر المنطقة'), findsNothing);
    expect(find.text('لا توجد مناطق متاحة ضمن المدينة الحالية'), findsNothing);
  });

  testWidgets('Deals Area control immediately re-enables when Nearby turns off',
      (tester) async {
    var tapped = false;
    await tester.pumpWidget(
      _filterContext(
        enabled: deals.dealsAreaFilterEnabled(nearbyActive: true),
        onTap: () => tapped = true,
      ),
    );
    expect(
      tester
          .widget<OutlinedButton>(
              find.widgetWithText(OutlinedButton, 'المنطقة'))
          .onPressed,
      isNull,
    );

    await tester.pumpWidget(
      _filterContext(
        enabled: deals.dealsAreaFilterEnabled(nearbyActive: false),
        onTap: () => tapped = true,
      ),
    );
    expect(
      tester
          .widget<OutlinedButton>(
              find.widgetWithText(OutlinedButton, 'المنطقة'))
          .onPressed,
      isNotNull,
    );
    await tester.tap(find.text('المنطقة'));
    expect(tapped, isTrue);
  });

  testWidgets('Stores Area control restores only after normal facets arrive',
      (tester) async {
    var tapped = false;
    await tester.pumpWidget(
      _filterContext(
        enabled: stores.storesAreaFilterEnabled(
          nearbyActive: true,
          normalAreaFacetsReady: false,
        ),
        onTap: () => tapped = true,
      ),
    );

    final button = tester.widget<OutlinedButton>(
      find.widgetWithText(OutlinedButton, 'المنطقة'),
    );
    expect(button.onPressed, isNull);

    await tester.pumpWidget(
      _filterContext(
        enabled: stores.storesAreaFilterEnabled(
          nearbyActive: false,
          normalAreaFacetsReady: false,
        ),
        onTap: () => tapped = true,
      ),
    );
    expect(
      tester
          .widget<OutlinedButton>(
              find.widgetWithText(OutlinedButton, 'المنطقة'))
          .onPressed,
      isNull,
    );

    await tester.pumpWidget(
      _filterContext(
        enabled: stores.storesAreaFilterEnabled(
          nearbyActive: false,
          normalAreaFacetsReady: true,
        ),
        onTap: () => tapped = true,
      ),
    );
    expect(
      tester
          .widget<OutlinedButton>(
              find.widgetWithText(OutlinedButton, 'المنطقة'))
          .onPressed,
      isNotNull,
    );
    await tester.tap(find.text('المنطقة'));
    expect(tapped, isTrue);
    expect(find.text('لا توجد مناطق متاحة ضمن المدينة الحالية'), findsNothing);
  });

  testWidgets('Stores Area control is disabled while Nearby is active',
      (tester) async {
    await tester.pumpWidget(
      _filterContext(
        enabled: stores.storesAreaFilterEnabled(
          nearbyActive: true,
          normalAreaFacetsReady: false,
        ),
        onTap: () {},
      ),
    );

    final button = tester.widget<OutlinedButton>(
      find.widgetWithText(OutlinedButton, 'المنطقة'),
    );
    expect(button.onPressed, isNull);
    await tester.tap(find.text('المنطقة'));
    expect(find.text('اختر المنطقة'), findsNothing);
    expect(find.text('لا توجد مناطق متاحة ضمن المدينة الحالية'), findsNothing);
  });
}

Widget _filterContext({required bool enabled, required VoidCallback onTap}) {
  return MaterialApp(
    home: Scaffold(
      body: Row(
        children: [
          FilterPill(
            label: 'المنطقة',
            icon: Icons.place_outlined,
            onPressed: enabled ? onTap : null,
          ),
        ],
      ),
    ),
  );
}
