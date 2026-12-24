import 'package:affario_user_app/core/utils/arabic_count.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('offers follow Arabic number agreement', () {
    expect(arabicCount(0, offerCountForms), '0 عروض');
    expect(arabicCount(1, offerCountForms), 'عرض واحد');
    expect(arabicCount(2, offerCountForms), 'عرضان');
    expect(arabicCount(3, offerCountForms), '3 عروض');
    expect(arabicCount(10, offerCountForms), '10 عروض');
    expect(arabicCount(11, offerCountForms), '11 عرضاً');
    expect(arabicCount(45, offerCountForms), '45 عرضاً');
    expect(arabicCount(100, offerCountForms), '100 عرض');
    expect(arabicCount(102, offerCountForms), '102 عرض');
    expect(arabicCount(103, offerCountForms), '103 عروض');
    expect(arabicCount(150, offerCountForms), '150 عرضاً');
  });

  test('stores, branches and active offers use their own forms', () {
    expect(arabicCount(23, storeCountForms), '23 متجراً');
    expect(arabicCount(2, branchCountForms), 'فرعان');
    expect(arabicCount(3, branchCountForms), '3 فروع');
    expect(arabicCount(2, activeOfferCountForms), 'عرضان نشطان');
    expect(arabicCount(12, activeOfferCountForms), '12 عرضاً نشطاً');
  });
}
