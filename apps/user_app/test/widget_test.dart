import 'package:affario_user_app/app/affario_app.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('Affario app renders the shell', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(const AffarioApp());

    expect(find.text('Affario'), findsOneWidget);
    expect(find.text('الرئيسية'), findsOneWidget);
  });
}
