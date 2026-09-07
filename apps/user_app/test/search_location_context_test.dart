import 'package:affario_user_app/core/search/unified_search.dart';
import 'package:affario_user_app/features/search/search_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('renders city-only search context', (tester) async {
    await tester.pumpWidget(_contextWidget(
      const SearchLocationContext(
          city: '\u0637\u0631\u0627\u0628\u0644\u0633', cityId: 'tripoli'),
    ));

    expect(
        find.text(
            '\u0627\u0644\u0628\u062d\u062b \u0641\u064a: \u0637\u0631\u0627\u0628\u0644\u0633'),
        findsOneWidget);
  });

  testWidgets('renders all locations when no specific location is selected',
      (tester) async {
    await tester.pumpWidget(_contextWidget(const SearchLocationContext()));

    expect(
        find.text(
            '\u0627\u0644\u0628\u062d\u062b \u0641\u064a: \u0643\u0644 \u0627\u0644\u0645\u0646\u0627\u0637\u0642'),
        findsOneWidget);
  });

  testWidgets('Nearby context takes precedence over saved city context',
      (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SearchLocationContextBanner(
            location: const SearchLocationContext(
              city: 'طرابلس',
              cityId: 'tripoli',
            ),
            nearbyActive: true,
          ),
        ),
      ),
    );

    expect(find.text('البحث في: قريب منك'), findsOneWidget);
    expect(find.text('البحث في: طرابلس'), findsNothing);
  });

  testWidgets('renders city and area search context', (tester) async {
    await tester.pumpWidget(_contextWidget(
      const SearchLocationContext(
        city: '\u0637\u0631\u0627\u0628\u0644\u0633',
        area:
            '\u0632\u0627\u0648\u064a\u0629 \u0627\u0644\u062f\u0647\u0645\u0627\u0646\u064a',
        cityId: 'tripoli',
        areaId: 'dahmani',
      ),
    ));

    expect(
      find.text(
        '\u0627\u0644\u0628\u062d\u062b \u0641\u064a: \u0637\u0631\u0627\u0628\u0644\u0633 / \u0632\u0627\u0648\u064a\u0629 \u0627\u0644\u062f\u0647\u0645\u0627\u0646\u064a',
      ),
      findsOneWidget,
    );
  });

  testWidgets('marks static suggestions as general ideas, not local results',
      (tester) async {
    await tester.pumpWidget(const MaterialApp(
      home: Scaffold(body: SearchSuggestionsDisclosure()),
    ));

    expect(
      find.text(
        '\u0623\u0641\u0643\u0627\u0631 \u0639\u0627\u0645\u0629 \u0644\u0644\u0628\u062d\u062b \u0648\u0644\u0627 \u062a\u0639\u0646\u064a \u062a\u0648\u0641\u0631 \u0646\u062a\u0627\u0626\u062c \u0641\u064a \u0645\u0648\u0642\u0639\u0643.',
      ),
      findsOneWidget,
    );
  });

  test('builds area-specific no-results copy', () {
    expect(
      searchNoResultsTitle(const SearchLocationContext(
        city: '\u0637\u0631\u0627\u0628\u0644\u0633',
        area:
            '\u0632\u0627\u0648\u064a\u0629 \u0627\u0644\u062f\u0647\u0645\u0627\u0646\u064a',
        cityId: 'tripoli',
        areaId: 'dahmani',
      )),
      '\u0644\u0627 \u062a\u0648\u062c\u062f \u0646\u062a\u0627\u0626\u062c \u0641\u064a \u0632\u0627\u0648\u064a\u0629 \u0627\u0644\u062f\u0647\u0645\u0627\u0646\u064a',
    );
  });

  test('builds city-specific and generic no-results copy', () {
    expect(
      searchNoResultsTitle(const SearchLocationContext(
        city: '\u0637\u0631\u0627\u0628\u0644\u0633',
        cityId: 'tripoli',
      )),
      '\u0644\u0627 \u062a\u0648\u062c\u062f \u0646\u062a\u0627\u0626\u062c \u0641\u064a \u0637\u0631\u0627\u0628\u0644\u0633',
    );
    expect(
      searchNoResultsTitle(const SearchLocationContext()),
      '\u0644\u0627 \u062a\u0648\u062c\u062f \u0646\u062a\u0627\u0626\u062c \u0645\u0637\u0627\u0628\u0642\u0629',
    );
  });

  test('only uses location-specific copy when both result tabs are empty', () {
    expect(
      shouldShowLocationSpecificNoResults(
        offersLoading: false,
        storesLoading: false,
        offersEmpty: true,
        storesEmpty: true,
        error: null,
      ),
      isTrue,
    );
    expect(
      shouldShowLocationSpecificNoResults(
        offersLoading: false,
        storesLoading: true,
        offersEmpty: true,
        storesEmpty: true,
        error: null,
      ),
      isFalse,
    );
  });

  test('search requests preserve shared selected city and area IDs', () {
    final request = UnifiedSearchRequestBuilder.build(
      UnifiedSearchQuery.parse('\u0642\u0647\u0648\u0629'),
      categoryIntentMapped: true,
      sharedCityId: 'tripoli',
      sharedAreaId: 'dahmani',
    );

    expect(request.cityId, 'tripoli');
    expect(request.areaId, 'dahmani');
  });

  test('auto-selects Stores only for a new stores-only result context', () {
    expect(
      searchResultTabForContext(
        offersTotal: 0,
        storesTotal: 1,
        currentTab: 0,
        userSelectedTab: false,
      ),
      1,
    );
    expect(
      searchResultTabForContext(
        offersTotal: 0,
        storesTotal: 1,
        currentTab: 0,
        userSelectedTab: true,
      ),
      0,
    );
  });
}

Widget _contextWidget(SearchLocationContext location) {
  return MaterialApp(
    home: Scaffold(
      body: SearchLocationContextBanner(
        location: location,
        nearbyActive: false,
      ),
    ),
  );
}
