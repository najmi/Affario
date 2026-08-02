import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/widgets/smart_facet_picker_sheet.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Widget buildSheet(List<PublicFacetOption> options) {
    return MaterialApp(
      home: Scaffold(
        body: SmartFacetPickerSheet(
          title: 'Categories',
          allLabel: 'All',
          allCount: options.fold(0, (total, option) => total + option.count),
          options: options,
          selectedId: null,
          icon: Icons.category_outlined,
          onSelect: (_) {},
          onClear: () {},
        ),
      ),
    );
  }

  testWidgets('preserves Backend facet order instead of sorting by counts',
      (tester) async {
    await tester.pumpWidget(
      buildSheet(const [
        PublicFacetOption(id: 'cafe', name: 'Cafe', count: 1),
        PublicFacetOption(id: 'restaurant', name: 'Restaurant', count: 9),
        PublicFacetOption(id: 'daily', name: 'Daily shopping', count: 2),
      ]),
    );

    final labels = tester
        .widgetList<Text>(find.byType(Text))
        .map((text) => text.data)
        .whereType<String>()
        .where(
            (text) => ['Cafe', 'Restaurant', 'Daily shopping'].contains(text))
        .toList();

    expect(labels, ['Cafe', 'Restaurant', 'Daily shopping']);
  });

  testWidgets('replaces location facets without retaining stale options',
      (tester) async {
    await tester.pumpWidget(
      buildSheet(const [
        PublicFacetOption(id: 'cafe', name: 'Cafe', count: 1),
        PublicFacetOption(id: 'restaurant', name: 'Restaurant', count: 1),
      ]),
    );
    expect(find.text('Cafe'), findsOneWidget);
    expect(find.text('Restaurant'), findsOneWidget);

    await tester.pumpWidget(
      buildSheet(const [
        PublicFacetOption(id: 'pharmacy', name: 'Pharmacy', count: 1),
      ]),
    );

    expect(find.text('Pharmacy'), findsOneWidget);
    expect(find.text('Cafe'), findsNothing);
    expect(find.text('Restaurant'), findsNothing);
  });

  testWidgets('collapses and expands unavailable options', (tester) async {
    await tester.pumpWidget(
      buildSheet(const [
        PublicFacetOption(id: 'available', name: 'Available', count: 2),
        PublicFacetOption(id: 'unavailable', name: 'Unavailable', count: 0),
      ]),
    );

    expect(find.text('Available'), findsOneWidget);
    expect(find.text('Unavailable'), findsNothing);
    await tester.tap(find.text(
        '\u0625\u0638\u0647\u0627\u0631 \u0627\u0644\u062e\u064a\u0627\u0631\u0627\u062a \u063a\u064a\u0631 \u0627\u0644\u0645\u062a\u0627\u062d\u0629 (1)'));
    await tester.pump();
    expect(find.text('Unavailable'), findsOneWidget);
  });

  testWidgets('omits unavailable control when every option is available',
      (tester) async {
    await tester.pumpWidget(
      buildSheet(const [
        PublicFacetOption(id: 'available', name: 'Available', count: 2),
      ]),
    );

    expect(
      find.textContaining(
          '\u0627\u0644\u062e\u064a\u0627\u0631\u0627\u062a \u063a\u064a\u0631 \u0627\u0644\u0645\u062a\u0627\u062d\u0629'),
      findsNothing,
    );
  });
}
