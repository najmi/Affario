import 'package:affario_user_app/core/api/api_client.dart';
import 'package:affario_user_app/features/deals/deal_details_sheet.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

Widget _host(OfferReportSender send) => MaterialApp(
      home: Directionality(
        textDirection: TextDirection.rtl,
        child: Scaffold(
          body: SingleChildScrollView(
            child: ReportIssueSheet(offerId: 'offer-1', send: send),
          ),
        ),
      ),
    );

void main() {
  testWidgets('sends the chosen reason and notes, then thanks the customer',
      (tester) async {
    final sent = <String>[];
    await tester.pumpWidget(_host((id, reason, notes) async {
      sent.add('$id|$reason|$notes');
    }));

    await tester.tap(find.text('السعر غير صحيح'));
    await tester.enterText(find.byType(TextField), 'السعر في المتجر أعلى');
    await tester.tap(find.text('إرسال البلاغ'));
    await tester.pumpAndSettle();

    expect(sent, ['offer-1|wrong_price|السعر في المتجر أعلى']);
    expect(find.text('شكراً، وصلنا بلاغك'), findsOneWidget);
    expect(find.textContaining('تجربة'), findsNothing);
  });

  testWidgets('explains the limit when too many reports were sent',
      (tester) async {
    await tester.pumpWidget(_host((_, __, ___) async {
      throw const ApiException(message: 'too many', statusCode: 429);
    }));

    await tester.tap(find.text('إرسال البلاغ'));
    await tester.pumpAndSettle();

    expect(find.textContaining('أرسلت بلاغات كثيرة'), findsOneWidget);
    expect(find.text('إرسال البلاغ'), findsOneWidget);
  });

  test('report reasons match the codes the server accepts', () {
    expect(offerReportReasons.map((reason) => reason.$1), [
      'offer_ended',
      'wrong_price',
      'wrong_location',
      'store_not_responding',
      'unclear_info',
      'other',
    ]);
  });
}
