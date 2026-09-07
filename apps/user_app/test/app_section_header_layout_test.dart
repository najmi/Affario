import 'package:affario_user_app/core/widgets/app_section_header.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('long nearby header remains bounded beside its action',
      (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Directionality(
          textDirection: TextDirection.rtl,
          child: Scaffold(
            body: SizedBox(
              width: 320,
              child: AppSectionHeader(
                title: '\u0639\u0631\u0648\u0636 \u0645\u0642\u0627\u0647\u064a \u0642\u0631\u064a\u0628\u0629 \u0645\u0646\u0643 (45)',
                titleMaxLines: 2,
                actionLabel: '\u0639\u0631\u0636 \u0627\u0644\u0643\u0644',
              ),
            ),
          ),
        ),
      ),
    );

    expect(find.text('\u0639\u0631\u0636 \u0627\u0644\u0643\u0644'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
