import 'package:affario_user_app/core/search/unified_search.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('builds one empty-text minimum-discount request for pure percent', () {
    final query = UnifiedSearchQuery.parse('\u0664\u0660\u066A');
    final request = UnifiedSearchRequestBuilder.build(
      query,
      categoryIntentMapped: true,
    );
    expect(request.text, '');
    expect(request.minDiscount, 40);
    expect(request.invalidPercent, isFalse);
  });

  test('keeps plain numeric input as text', () {
    final request = UnifiedSearchRequestBuilder.build(
      UnifiedSearchQuery.parse('40'),
      categoryIntentMapped: true,
    );
    expect(request.text, '40');
    expect(request.minDiscount, isNull);
  });

  test('marks invalid percentages without producing a threshold', () {
    final request = UnifiedSearchRequestBuilder.build(
      UnifiedSearchQuery.parse('101%'),
      categoryIntentMapped: true,
    );
    expect(request.invalidPercent, isTrue);
    expect(request.minDiscount, isNull);
  });

  test('an explicit category resolves an inferred category token', () {
    final query = UnifiedSearchQuery.parse('قهوة');

    expect(
      UnifiedSearchRequestBuilder.build(query, categoryIntentMapped: true).text,
      isNull,
    );
    expect(
      UnifiedSearchRequestBuilder.build(query, categoryIntentMapped: false)
          .text,
      'قهوة',
    );
  });

  test('extracts a canonical area and removes it from the request text', () {
    final query = UnifiedSearchQuery.parse(
      '\u0643\u0627\u0641\u064a\u0647 \u062d\u064a \u0627\u0644\u0623\u0646\u062f\u0644\u0633',
    );

    expect(
        query.area, '\u062d\u064a \u0627\u0644\u0623\u0646\u062f\u0644\u0633');
    expect(query.city, '\u0637\u0631\u0627\u0628\u0644\u0633');
    expect(
      UnifiedSearchRequestBuilder.build(query, categoryIntentMapped: true).text,
      '\u0643\u0627\u0641\u064a\u0647',
    );
  });

  test('normalizes area spelling variants and keeps unknown places in text',
      () {
    final known = UnifiedSearchQuery.parse(
      '\u0643\u0627\u0641\u064a\u0647 \u062d\u064a \u0627\u0644\u0627\u0646\u062f\u0644\u0633',
    );
    final unknown = UnifiedSearchQuery.parse(
        '\u0643\u0627\u0641\u064a\u0647 \u0627\u0644\u0645\u0631\u062c');

    expect(
        known.area, '\u062d\u064a \u0627\u0644\u0623\u0646\u062f\u0644\u0633');
    expect(unknown.area, isNull);
    expect(unknown.cityQuery.searchText,
        '\u0643\u0627\u0641\u064a\u0647 \u0627\u0644\u0645\u0631\u062c');
  });
}
