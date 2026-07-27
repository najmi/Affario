import 'package:affario_user_app/features/auth/otp_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('does not display a development OTP and keeps the form usable',
      (WidgetTester tester) async {
    await tester.pumpWidget(
      const MaterialApp(home: OtpScreen()),
    );

    expect(find.textContaining('رمز التطوير'), findsNothing);
    expect(find.text('123456'), findsNothing);

    final otpInput = find.byKey(const ValueKey('otp-code-input'));
    expect(otpInput, findsOneWidget);
    await tester.enterText(otpInput, '123456');
    expect(tester.widget<TextField>(otpInput).controller!.text, '123456');
    expect(find.text('123456'), findsOneWidget);
    expect(find.byType(FilledButton), findsOneWidget);

    await tester.pumpWidget(const SizedBox());
  });
}
