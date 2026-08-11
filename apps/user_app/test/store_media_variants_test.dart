import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/api/public_browsing_adapters.dart';
import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/core/widgets/store_card.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('store variants prefer thumbnail and retain legacy main URLs', () {
    final variant = PublicStoreSummary.fromJson({
      'id': 's',
      'nameAr': 'متجر',
      'logoImageUrl': '/logo.webp',
      'logoThumbnailUrl': '/thumb.webp',
      'coverImageUrl': '/cover.webp',
      'coverCardImageUrl': '/card.webp',
    });
    final legacy = PublicStoreSummary.fromJson(
        {'id': 's', 'nameAr': 'متجر', 'logoImageUrl': '/logo.webp'});
    expect(storeSummaryToMock(variant).logoThumbnailUrl, isNotNull);
    expect(storeSummaryToMock(legacy).logoThumbnailUrl,
        storeSummaryToMock(legacy).logoImageUrl);
    expect(storeSummaryToMock(legacy).coverCardImageUrl,
        storeSummaryToMock(legacy).coverImageUrl);
  });

  testWidgets('cover strip is conditional and card remains readable',
      (tester) async {
    MockStore store({String? cover}) => MockStore(
        id: 's',
        name: 'متجر',
        category: 'فئة',
        area: 'طرابلس',
        branches: 1,
        hasActiveDeals: true,
        coverCardImageUrl: cover);
    await tester.pumpWidget(MaterialApp(home: StoreCard(store: store())));
    expect(find.text('متجر'), findsOneWidget);
    expect(find.byType(Image), findsNothing);
    await tester.pumpWidget(MaterialApp(
        home:
            StoreCard(store: store(cover: 'https://example.test/card.webp'))));
    expect(find.byType(Image), findsOneWidget);
  });
}
