import 'package:flutter_test/flutter_test.dart';
import 'package:affario_user_app/features/search/search_text_normalizer.dart';

void main() {
  test('normalizes Arabic variants consistently', () {
    expect(SearchTextNormalizer.normalize('  قَهْوة  '), 'قهوه');
    expect(SearchTextNormalizer.normalize('أدوية'), 'ادويه');
    expect(SearchTextNormalizer.normalize('مدرسة'), 'مدرسه');
  });
  test('normalizes Arabic digit percent forms', () {
    expect(SearchTextNormalizer.percentThreshold('٤٠٪'), 40);
    expect(SearchTextNormalizer.percentThreshold('%40'), 40);
    expect(SearchTextNormalizer.percentThreshold('40 ٪'), 40);
  });
}
