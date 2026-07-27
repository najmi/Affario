import 'package:flutter_test/flutter_test.dart';
import 'package:affario_user_app/features/search/search_aliases.dart';
import 'package:affario_user_app/features/search/search_text_normalizer.dart';

void main() {
  test('normalizes Arabic variants without changing ta marbuta', () {
    expect(SearchTextNormalizer.normalize('  قَهْوة  '), 'قهوة');
    expect(SearchTextNormalizer.normalize('أدوية'), 'ادوية');
    expect(SearchTextNormalizer.normalize('مدرسة'), 'مدرسة');
  });
  test('normalizes Arabic digit percent forms', () {
    expect(SearchTextNormalizer.percentThreshold('٤٠٪'), 40);
    expect(SearchTextNormalizer.percentThreshold('%40'), 40);
    expect(SearchTextNormalizer.percentThreshold('40 ٪'), 40);
  });
  test('maps coffee aliases', () {
    expect(searchAliasGroupFor('كافيهات'), 'cafes');
    expect(searchAliasGroupFor('coffee'), 'cafes');
  });
}
