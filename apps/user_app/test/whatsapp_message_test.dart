import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/core/utils/share_content.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('offer message names Affario in Arabic and adds the offer link', () {
    final message = offerWhatsAppMessage(
      _deal(shareUrl: 'https://www.affario.example/offers/1'),
    );

    expect(message, contains('عرض «خصم القهوة» لدى مقهى روق على أفاريو'));
    expect(message, isNot(contains('Affario')));
    expect(message.split('\n').last, 'https://www.affario.example/offers/1');
  });

  test('offer message leaves out a missing or private link', () {
    for (final url in [null, '/offers/1', 'http://localhost:3000/offers/1']) {
      final message = offerWhatsAppMessage(_deal(shareUrl: url));
      expect(message, isNot(contains('http')));
      expect(message, isNot(contains('/offers/')));
      expect(message, isNot(contains('\n')));
    }
  });

  test('store message tells the merchant the customer came from Affario', () {
    final message = storeWhatsAppMessage(
      MockStore(
        id: 'store-1',
        name: 'مقهى روق',
        category: 'مقاهي',
        area: 'حي الأندلس',
        branches: 1,
        hasActiveDeals: true,
        shareUrl: 'https://www.affario.example/stores/1',
      ),
    );

    expect(message, startsWith('مرحباً، وصلت إلى مقهى روق عبر أفاريو'));
    expect(message, endsWith('https://www.affario.example/stores/1'));
  });
}

MockDeal _deal({String? shareUrl}) => MockDeal(
      id: 'deal-1',
      title: 'خصم القهوة',
      storeName: 'مقهى روق',
      category: 'مقاهي',
      area: 'حي الأندلس',
      discountLabel: '25%',
      endsIn: 'ينتهي غداً',
      availabilityNote: '',
      shareUrl: shareUrl,
    );
