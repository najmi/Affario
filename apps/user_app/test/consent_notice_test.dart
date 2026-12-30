import 'dart:io';

import 'package:affario_user_app/features/auth/consent_notice.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('sign-in shows the consent sentence with a link when configured',
      (tester) async {
    await tester.pumpWidget(const MaterialApp(
      home: Scaffold(
        body: ConsentNotice(policiesUrl: 'https://affario.example/privacy'),
      ),
    ));

    expect(find.text(ConsentNotice.text), findsOneWidget);
    expect(find.text('قراءة الشروط وسياسة الخصوصية'), findsOneWidget);
  });

  testWidgets('without a published policy the sentence still shows, no link',
      (tester) async {
    await tester.pumpWidget(const MaterialApp(
      home: Scaffold(body: ConsentNotice(policiesUrl: '')),
    ));

    expect(find.text(ConsentNotice.text), findsOneWidget);
    expect(find.text('قراءة الشروط وسياسة الخصوصية'), findsNothing);
  });

  test('Android asks for approximate location only', () {
    final manifest =
        File('android/app/src/main/AndroidManifest.xml').readAsStringSync();
    expect(manifest, contains('android.permission.ACCESS_COARSE_LOCATION'));
    expect(
        manifest, isNot(contains('android.permission.ACCESS_FINE_LOCATION')));
  });
}
