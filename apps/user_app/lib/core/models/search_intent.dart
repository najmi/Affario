import 'category_display_config.dart';
import '../mock_data/mock_models.dart';

class SearchIntent {
  const SearchIntent({
    required this.originalText,
    required this.searchText,
    required this.categoryConfig,
    required this.minimumDiscountPercent,
  });

  final String originalText;
  final String? searchText;
  final CategoryDisplayConfig? categoryConfig;
  final int? minimumDiscountPercent;

  static SearchIntent parse(String value) {
    final original = value.trim();
    final discount = _extractDiscountThreshold(original);
    final textWithoutDiscount = _removeDiscountTokens(original);
    final category = categoryVisualForSearchText(textWithoutDiscount);
    final textWithoutCategory = category == null
        ? textWithoutDiscount
        : removeCategorySearchTerms(textWithoutDiscount, category);
    final cleaned = textWithoutCategory.replaceAll(RegExp(r'\s+'), ' ').trim();

    return SearchIntent(
      originalText: original,
      searchText: cleaned.isEmpty ? null : cleaned,
      categoryConfig: category,
      minimumDiscountPercent: discount,
    );
  }

  bool get hasStructuredSearch =>
      categoryConfig != null || minimumDiscountPercent != null;

  List<MockDeal> filterDealsByDiscount(List<MockDeal> deals) {
    final threshold = minimumDiscountPercent;
    if (threshold == null) return deals;
    return deals.where((deal) {
      final value = _extractDiscountThreshold(deal.discountLabel);
      return value != null && value >= threshold;
    }).toList(growable: false);
  }
}

int? _extractDiscountThreshold(String value) {
  final normalized = _normalizeDigitsAndPercent(value);
  if (!normalized.contains('%')) return null;
  final matches = <int>[];
  for (final match
      in RegExp(r'(\d{1,3})\s*%|%\s*(\d{1,3})').allMatches(normalized)) {
    final raw = match.group(1) ?? match.group(2);
    final parsed = int.tryParse(raw ?? '');
    if (parsed == null) continue;
    if (parsed < 0 || parsed > 100) continue;
    matches.add(parsed);
  }
  if (matches.isEmpty) return null;
  matches.sort();
  return matches.last;
}

String _removeDiscountTokens(String value) {
  final normalized = _normalizeDigitsAndPercent(value);
  return normalized
      .replaceAll(RegExp(r'(\d{1,3})\s*%|%\s*(\d{1,3})'), ' ')
      .replaceAll(RegExp(r'\s+'), ' ')
      .trim();
}

String _normalizeDigitsAndPercent(String value) {
  const arabicIndic = '٠١٢٣٤٥٦٧٨٩';
  const easternArabicIndic = '۰۱۲۳۴۵۶۷۸۹';
  var result = value.replaceAll('٪', '%');
  for (var i = 0; i < 10; i += 1) {
    result = result
        .replaceAll(arabicIndic[i], '$i')
        .replaceAll(easternArabicIndic[i], '$i');
  }
  return result;
}
