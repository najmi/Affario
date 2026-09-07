import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/core/models/search_intent.dart';
import 'package:affario_user_app/features/search/search_screen.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('contextually resolves the ambiguous cafe token', () {
    expect(_intent('\u0643\u0627\u0641\u064a').categoryConfig?.key, 'cafes');
    expect(
      _intent('\u0643\u0627\u0641\u064a',
              context:
                  '\u0643\u0627\u0641\u064a \u0637\u0631\u0627\u0628\u0644\u0633')
          .categoryConfig
          ?.key,
      'cafes',
    );
    expect(
      _intent('\u0647\u0630\u0627 \u0627\u0644\u0639\u0631\u0636 \u0643\u0627\u0641\u064a')
          .categoryConfig,
      isNull,
    );
  });

  test('cafe and fashion aliases resolve to their result families', () {
    for (final value in const [
      '\u0643\u0627\u0641\u064a\u0647',
      '\u0643\u0627\u0641\u064a\u0647\u0627\u062a',
      '\u0643\u0627\u0641\u064a\u0629',
      '\u0642\u0647\u0648\u0629',
      '\u0642\u0647\u0648\u0647',
      '\u0643\u0648\u0641\u064a',
      'cafe',
      'coffee',
    ]) {
      expect(_intent(value).categoryConfig?.key, 'cafes');
    }
    for (final value in const [
      '\u0645\u0644\u0627\u0628\u0633',
      '\u0623\u0632\u064a\u0627\u0621',
      '\u0627\u0632\u064a\u0627\u0621',
      '\u0645\u0648\u0636\u0629',
      '\u062d\u0642\u0627\u0626\u0628',
      '\u0627\u0643\u0633\u0633\u0648\u0627\u0631\u0627\u062a',
      '\u0625\u0643\u0633\u0633\u0648\u0627\u0631\u0627\u062a',
    ]) {
      expect(_intent(value).categoryConfig?.key, 'fashion');
    }
  });

  test('keeps a fashion alias while parsing its percentage threshold', () {
    final intent = _intent('\u0623\u0632\u064a\u0627\u0621 30%');
    expect(intent.categoryConfig?.key, 'fashion');
    expect(intent.minimumDiscountPercent, 30);
    expect(intent.searchText, isNull);
  });

  test('resolves expanded category aliases with conservative normalization',
      () {
    for (final value in const [
      '\u0645\u0642\u0647\u0649',
      '\u0645\u0642\u0627\u0647\u064A',
      '\u0643\u0627\u0641\u064A',
      '\u0644\u0627\u062A\u064A\u0647',
      '\u0643\u0627\u0628\u062A\u0634\u064A\u0646\u0648',
      '\u0627\u0633\u0628\u0631\u064A\u0633\u0648',
      '\u0645\u0648\u0643\u0627',
      '\u0645\u064F\u0642\u0652\u0647\u064B\u0649',
    ]) {
      expect(_intent(value).categoryConfig?.key, 'cafes');
    }
    expect(
        _intent('\u0645\u0637\u0639\u0645').categoryConfig?.key, 'restaurants');
    expect(_intent('\u0635\u064A\u062F\u0644\u064A\u0629').categoryConfig?.key,
        'health_pharmacy');
    expect(_intent('\u0645\u0643\u062A\u0628\u0629').categoryConfig?.key,
        'stationery_office');
    expect(_intent('\u0627\u0645 \u0648\u0637\u0641\u0644').categoryConfig?.key,
        'mother_baby');
    expect(
        _intent('\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A\u0627\u062A')
            .categoryConfig
            ?.key,
        'electronics');
    expect(
        _intent('\u0646\u0628\u0627\u062A\u0627\u062A').categoryConfig, isNull);
  });

  test('covers one high-signal forcing alias for every public category', () {
    const cases = <String, String>{
      'قهوة': 'cafes',
      'شاورما': 'restaurants',
      'بقالة': 'daily_shopping',
      'فيتامين': 'health_pharmacy',
      'دفاتر': 'stationery_office',
      'مكياج': 'beauty_care',
      'حفاضات': 'mother_baby',
      'معجنات': 'bakery_sweets',
      'فساتين': 'fashion',
      'سماعات': 'electronics',
      'تليفون': 'mobile_computer',
      'غسالة': 'home_appliances',
      'ديكور': 'home',
      'صيانة': 'services',
      'بطارية': 'cars',
      'كرة قدم': 'fitness',
      'سينما': 'entertainment',
      'تدريب': 'education',
      'قطط': 'pets',
    };
    for (final entry in cases.entries) {
      expect(_intent(entry.key).categoryConfig?.key, entry.value);
    }
  });

  test('does not force ambiguous category words', () {
    for (final value in const [
      'عصير',
      'كريب',
      'عناية',
      'أطفال',
      'بيت',
      'خدمات',
      'رياضة'
    ]) {
      expect(_intent(value).categoryConfig, isNull);
    }
    expect(_intent('هذا العرض كافي').categoryConfig, isNull);
  });

  test('keeps multi-category drink and crepe intents for backend matching', () {
    for (final value in const [
      '\u0639\u0635\u064A\u0631',
      '\u0643\u0631\u064A\u0628'
    ]) {
      final intent = _intent(value);
      expect(intent.categoryConfig, isNull);
      expect(intent.searchText, value);
    }
  });

  test('uses the numeric discount percentage as a minimum threshold', () {
    final intent = _intent('30%');
    final matchingDeals = intent.filterDealsByDiscount([
      _deal(id: 'equal', discountPercent: 30),
      _deal(id: 'above', discountPercent: 40),
      _deal(id: 'below', discountPercent: 20),
    ]);
    expect(matchingDeals.map((deal) => deal.id), ['equal', 'above']);

    final fortyPercentDeals = _intent('40%').filterDealsByDiscount([
      _deal(id: 'forty', discountPercent: 40),
      _deal(id: 'thirty', discountPercent: 30),
    ]);
    expect(fortyPercentDeals.map((deal) => deal.id), ['forty']);
  });

  test('uses an empty API text and canonical IDs for pure percent search', () {
    final intent = _intent('40%');
    final matchingDeals = intent.filterDealsByDiscount([
      _deal(id: 'equal', storeId: 'store-a', discountPercent: 40),
      _deal(id: 'above', storeId: 'store-b', discountPercent: 50),
      _deal(id: 'below', storeId: 'store-c', discountPercent: 39),
    ]);
    expect(intent.searchText, isNull);
    expect(intent.requestSearchText, '');
    expect(matchingDeals.map((deal) => deal.id), ['equal', 'above']);
    expect(
      storesMatchingDeals(
        [_store('store-a'), _store('store-b'), _store('store-c')],
        matchingDeals,
      ).map((store) => store.id),
      ['store-a', 'store-b'],
    );
  });

  test('rejects invalid percentages while leaving plain numbers as text', () {
    for (final value in const ['0%', '101%', '-10%', 'invalid%']) {
      final intent = _intent(value);
      expect(intent.hasInvalidDiscountPercent, isTrue);
      expect(intent.filterDealsByDiscount([_deal(id: 'deal')]), isEmpty);
    }
    final plainNumber = _intent('40');
    expect(plainNumber.minimumDiscountPercent, isNull);
    expect(plainNumber.hasInvalidDiscountPercent, isFalse);
    expect(plainNumber.searchText, '40');
  });
}

SearchIntent _intent(String value, {String? context}) =>
    SearchIntent.parse(value, context: context);

MockDeal _deal({
  required String id,
  String? storeId,
  String discount = '40%',
  double? discountPercent,
}) =>
    MockDeal(
      id: id,
      title: id,
      storeName: id,
      category: 'category',
      area: 'area',
      discountLabel: discount,
      endsIn: 'soon',
      availabilityNote: 'active',
      storeId: storeId,
      discountPercent: discountPercent,
    );

MockStore _store(String id) => MockStore(
      id: id,
      name: id,
      category: 'category',
      area: 'area',
      branches: 1,
      hasActiveDeals: true,
    );
