import 'package:affario_user_app/core/state/recent_search_repository.dart';
import 'package:affario_user_app/core/storage/recent_search_store.dart';
import 'package:affario_user_app/features/search/search_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('live search rebuilds keep the input focused while typing',
      (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: SearchScreen(
          recentSearchRepository: RecentSearchRepository(
            store: _MemoryRecentSearchStore(),
          ),
        ),
      ),
    );

    final input = find.byType(TextField);
    await tester.tap(input);
    await tester.enterText(input, 'ق');
    await tester.enterText(input, 'قه');
    await tester.enterText(input, 'قهو');
    await tester.enterText(input, 'قهوة');
    await tester.pump(const Duration(milliseconds: 500));

    final field = tester.widget<TextField>(input);
    expect(field.controller?.text, 'قهوة');
    expect(field.focusNode?.hasFocus, isTrue);
    expect(tester.takeException(), isNull);
  });
}

class _MemoryRecentSearchStore implements RecentSearchStore {
  String? value;

  @override
  Future<String?> readRecentSearches() async => value;

  @override
  Future<void> writeRecentSearches(String value) async {
    this.value = value;
  }
}
