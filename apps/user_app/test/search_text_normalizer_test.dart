import 'package:flutter_test/flutter_test.dart';
import 'package:affario_user_app/features/search/search_text_normalizer.dart';

void main() {
  test('normalizes Arabic variants consistently', () {
    expect(SearchTextNormalizer.normalize('  قَهْوة  '), 'قهوة');
    expect(SearchTextNormalizer.normalize('أدوية'), 'ادوية');
    expect(SearchTextNormalizer.normalize('مدرسة'), 'مدرسه');
  });
  test('normalizes Arabic digit percent forms', () {
    expect(SearchTextNormalizer.percentThreshold('٤٠٪'), 40);
    expect(SearchTextNormalizer.percentThreshold('%40'), 40);
    expect(SearchTextNormalizer.percentThreshold('40 ٪'), 40);
  });
}
