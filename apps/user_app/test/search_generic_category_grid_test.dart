import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/features/search/search_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('keeps backend order and hides only categories with no combined content',
      () {
    final categories = <MockCategory>[
      const MockCategory(
        id: 'offers-only',
        name: 'العروض',
        icon: 'shopping',
        colorValue: 0xFF0F766E,
      ),
      const MockCategory(
        id: 'stores-only',
        name: 'المتاجر',
        icon: 'shopping',
        colorValue: 0xFF0F766E,
      ),
      const MockCategory(
        id: 'empty',
        name: 'فارغ',
        icon: 'shopping',
        colorValue: 0xFF0F766E,
      ),
    ];
    final visible = availableSearchLandingCategories(categories, const [
      PublicSearchCategoryAvailability(
        categoryId: 'offers-only',
        offerCount: 1,
        storeCount: 0,
      ),
      PublicSearchCategoryAvailability(
        categoryId: 'stores-only',
        offerCount: 0,
        storeCount: 1,
      ),
      PublicSearchCategoryAvailability(
        categoryId: 'empty',
        offerCount: 0,
        storeCount: 0,
      ),
    ]);

    expect(
        visible.map((category) => category.id), ['offers-only', 'stores-only']);
  });

  testWidgets('renders every server-ordered category safely at narrow width',
      (tester) async {
    final categories = <MockCategory>[
      for (var index = 1; index <= 5; index++)
        MockCategory(
          name: 'فئة $index',
          icon: 'shopping',
          colorValue: 0xFF0F766E,
        ),
    ];

    await tester.pumpWidget(
      MaterialApp(
        home: Directionality(
          textDirection: TextDirection.rtl,
          child: SizedBox(
            width: 360,
            child: SingleChildScrollView(
              child: SearchGenericCategoryGrid(
                categories: categories,
                onCategoryTap: (_) {},
              ),
            ),
          ),
        ),
      ),
    );

    for (final category in categories) {
      expect(find.text(category.name), findsOneWidget);
    }
    final renderedNames = tester
        .widgetList<Text>(find.byType(Text))
        .map((text) => text.data)
        .whereType<String>()
        .where((name) => categories.any((category) => category.name == name))
        .toList();
    expect(renderedNames, categories.map((category) => category.name).toList());
    expect(tester.takeException(), isNull);
  });
}
