import 'dart:convert';
import 'dart:typed_data';

import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/api/public_browsing_adapters.dart';
import 'package:affario_user_app/core/widgets/store_logo_avatar.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('offer adapter retains the nested API store logo URL', () {
    final deal = offerToMock(PublicOffer.fromJson({
      'id': 'offer-1',
      'title': 'عرض',
      'store': {
        'id': 'store-1',
        'nameAr': 'متجر طويل الاسم',
        'logoImageId': 'logo-1',
        'logoImageUrl': '/uploads/store-logo.jpg',
      },
    }));

    expect(deal.storeId, 'store-1');
    expect(deal.storeLogoImageUrl, '/uploads/store-logo.jpg');
  });

  testWidgets('null logo shows a stable store-logo fallback', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: StoreLogoAvatar(
            storeName: 'متجر طويل الاسم لا ينبغي أن يفيض',
            imageUrl: null,
          ),
        ),
      ),
    );

    expect(find.bySemanticsLabel('شعار متجر متجر طويل الاسم لا ينبغي أن يفيض'),
        findsOneWidget);
    expect(find.text('م'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('broken logo image shows the same stable fallback',
      (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: StoreLogoAvatar(
            storeName: 'متجر',
            imageUrl: '/uploads/broken-logo.jpg',
            imageProvider: MemoryImage(Uint8List.fromList([0])),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.bySemanticsLabel('شعار متجر متجر'), findsOneWidget);
    expect(find.text('م'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('successful logo provider renders instead of the fallback',
      (tester) async {
    final imageBytes = base64Decode(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9JkVcAAAAASUVORK5CYII=',
    );
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: StoreLogoAvatar(
            storeName: 'متجر',
            imageUrl: '/uploads/logo.png',
            imageProvider: MemoryImage(imageBytes),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byType(Image), findsOneWidget);
    expect(find.text('م'), findsNothing);
    expect(find.bySemanticsLabel('شعار متجر متجر'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
