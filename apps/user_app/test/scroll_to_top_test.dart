import 'package:affario_user_app/core/widgets/scroll_to_top_button.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('is absent when hidden', (WidgetTester tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: ScrollToTopButton(visible: false, onPressed: _noop),
        ),
      ),
    );

    expect(find.byKey(const ValueKey('scroll-to-top-button')), findsNothing);
  });

  testWidgets('is accessible and invokes its callback when visible',
      (WidgetTester tester) async {
    var taps = 0;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ScrollToTopButton(
            visible: true,
            onPressed: () => taps += 1,
          ),
        ),
      ),
    );

    expect(find.byKey(const ValueKey('scroll-to-top-button')), findsOneWidget);
    expect(find.bySemanticsLabel('العودة إلى الأعلى'), findsOneWidget);
    await tester.tap(find.byKey(const ValueKey('scroll-to-top-button')));
    expect(taps, 1);
  });
}

void _noop() {}
