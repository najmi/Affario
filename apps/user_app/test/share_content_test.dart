import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/core/utils/share_content.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('formats a complete offer once with its truthful context', () {
    final content = offerShareContent(_deal());

    expect(content.text, contains('عرض خصم القهوة'));
    expect(content.text, contains('خصم 25% لدى مقهى روق'));
    expect(content.text, contains('في حي الأندلس'));
    expect(content.text, contains('ينتهي غداً'));
    expect(content.text, contains('https://www.affario.example/deals/coffee'));
    expect(content.text, isNot(contains('localhost')));
    expect(content.subject, 'عرض من أفاريو');
  });

  test('omits unavailable offer fields without blank placeholders', () {
    final content = offerShareContent(
      _deal(discount: '', area: '', expiry: '', shareUrl: null),
    );

    expect(content.text, isNot(contains('\nخصم ')));
    expect(content.text, isNot(contains('\n\n')));
    expect(content.text, contains('لدى مقهى روق'));
  });

  test('uses a concise branch label only for branch-scoped offers', () {
    final content = offerShareContent(
      _deal(branchId: 'branch-1', branchName: 'الفرع الرئيسي'),
    );

    expect(content.text, contains('فرع الفرع الرئيسي'));
  });

  test('never includes local or private share URLs', () {
    for (final url in [
      'http://localhost:3000/deals/1',
      'https://127.0.0.1/deals/1',
      'https://192.168.1.5/deals/1',
      'https://10.0.2.2/deals/1',
      '/deals/1',
    ]) {
      final content = offerShareContent(_deal(shareUrl: url));
      expect(content.text, isNot(contains(url)));
      expect(content.publicUrl, isNull);
    }
  });

  test('offer sharing falls back to a safe app link when it has none', () {
    const appUrl = 'https://www.affario.example/app';
    final fallback = offerShareContent(
      _deal(shareUrl: null),
      fallbackUrl: appUrl,
    );
    expect(fallback.publicUrl, appUrl);
    expect(fallback.text.split('\n').last, appUrl);

    const ownUrl = 'https://www.affario.example/deals/1';
    final own = offerShareContent(
      _deal(shareUrl: ownUrl),
      fallbackUrl: appUrl,
    );
    expect(own.publicUrl, ownUrl);
    expect(own.text, isNot(contains(appUrl)));

    final unsafe = offerShareContent(
      _deal(shareUrl: null),
      fallbackUrl: 'http://localhost:3000',
    );
    expect(unsafe.publicUrl, isNull);
    expect(unsafe.text, isNot(contains('localhost')));
  });

  test('formats store sharing at store level and omits zero offers', () {
    final content = storeShareContent(
      const MockStore(
        id: 'store-1',
        name: 'بيتك أجمل',
        category: 'المنزل',
        area: 'قرقارش',
        address: 'شارع الجمهورية',
        branches: 3,
        hasActiveDeals: true,
        activeOfferCount: 2,
      ),
    );
    final zero = storeShareContent(
      const MockStore(
        id: 'store-2',
        name: 'متجر هادئ',
        category: 'أزياء',
        area: 'طرابلس',
        branches: 4,
        hasActiveDeals: false,
      ),
    );

    expect(content.text, contains('المنزل في شارع الجمهورية'));
    expect(content.text, contains('لديه عرضان حالياً'));
    expect(content.text, isNot(contains('فرع')));
    expect(content.subject, 'متجر على أفاريو');
    expect(zero.text, isNot(contains('لديه 0 عروض')));
  });

  test('app sharing includes only an explicitly safe configured URL', () {
    final safe = appShareContent(
      configuredUrl: 'https://www.affario.example/app',
    );
    expect(
      safe.text,
      contains('https://www.affario.example/app'),
    );
    expect(safe.publicUrl, 'https://www.affario.example/app');
    expect(safe.subject, 'اكتشف أفاريو');
    final unsafe = appShareContent(configuredUrl: 'http://localhost:3000');
    expect(
      unsafe.text,
      isNot(contains('localhost')),
    );
    expect(unsafe.publicUrl, isNull);
  });
}

MockDeal _deal({
  String discount = '25%',
  String area = 'حي الأندلس',
  String expiry = 'ينتهي غداً',
  String? shareUrl = 'https://www.affario.example/deals/coffee',
  String? branchId,
  String? branchName,
}) {
  return MockDeal(
    id: 'deal-1',
    title: 'خصم القهوة',
    storeName: 'مقهى روق',
    category: 'مقاهي',
    area: area,
    discountLabel: discount,
    endsIn: expiry,
    availabilityNote: '',
    shareUrl: shareUrl,
    branchScopedBranchId: branchId,
    offerBranchName: branchName,
  );
}
