import 'category_display_config.dart';
import '../mock_data/mock_models.dart';
import '../search/generated_search_intents.dart';

class SearchIntent {
  const SearchIntent({
    required this.originalText,
    required this.searchText,
    required this.categoryConfig,
    required this.minimumDiscountPercent,
    required this.hasInvalidDiscountPercent,
  });

  final String originalText;
  final String? searchText;
  final CategoryDisplayConfig? categoryConfig;
  final int? minimumDiscountPercent;
  final bool hasInvalidDiscountPercent;

  static SearchIntent parse(String value, {String? context}) {
    final original = value.trim();
    final discount = _discountSearch(original);
    final textWithoutDiscount = _removeDiscountTokens(original);
    final definition = _searchIntentDefinition(
      textWithoutDiscount,
      context: context ?? original,
    );
    final category =
        definition == null ? null : categoryVisualForKey(definition.key);
    final textWithoutCategory = definition == null
        ? textWithoutDiscount
        : _removeCategoryTerms(
            textWithoutDiscount,
            definition: definition,
          );
    final cleaned = textWithoutCategory.replaceAll(RegExp(r'\s+'), ' ').trim();

    return SearchIntent(
      originalText: original,
      searchText: cleaned.isEmpty ? null : cleaned,
      categoryConfig: category,
      minimumDiscountPercent: discount.threshold,
      hasInvalidDiscountPercent: discount.isInvalid,
    );
  }

  bool get hasStructuredSearch =>
      categoryConfig != null ||
      minimumDiscountPercent != null ||
      hasInvalidDiscountPercent;

  bool get isPurePercentSearch =>
      minimumDiscountPercent != null &&
      categoryConfig == null &&
      searchText == null;

  String? get requestSearchText => isPurePercentSearch ? '' : searchText;

  List<MockDeal> filterDealsByDiscount(List<MockDeal> deals) {
    final threshold = minimumDiscountPercent;
    if (hasInvalidDiscountPercent) return const [];
    if (threshold == null) return deals;
    return deals.where((deal) {
      final value =
          deal.discountPercent ?? _discountSearch(deal.discountLabel).threshold;
      return value != null && value >= threshold;
    }).toList(growable: false);
  }
}

class _DiscountSearch {
  const _DiscountSearch({this.threshold, required this.isInvalid});

  final int? threshold;
  final bool isInvalid;
}

_DiscountSearch _discountSearch(String value) {
  final normalized = _normalizeDigitsAndPercent(value);
  if (!normalized.contains('%')) {
    return const _DiscountSearch(isInvalid: false);
  }
  final matches = <int>[];
  var hasInvalid = false;
  for (final match in RegExp(
    r'(-?\d{1,3})\s*%|%\s*(-?\d{1,3})',
  ).allMatches(normalized)) {
    final raw = match.group(1) ?? match.group(2);
    final parsed = int.tryParse(raw ?? '');
    if (parsed == null) continue;
    if (parsed < 1 || parsed > 100) {
      hasInvalid = true;
      continue;
    }
    matches.add(parsed);
  }
  if (matches.isEmpty) {
    return const _DiscountSearch(isInvalid: true);
  }
  matches.sort();
  return _DiscountSearch(threshold: matches.last, isInvalid: hasInvalid);
}

String _removeDiscountTokens(String value) {
  final normalized = _normalizeDigitsAndPercent(value);
  return normalized
      .replaceAll(RegExp(r'-?\d{1,3}\s*%|%\s*-?\d{1,3}'), ' ')
      .replaceAll(RegExp(r'\s+'), ' ')
      .trim();
}

String _removeCategoryTerms(
  String value, {
  required SearchIntentDefinition definition,
}) {
  var result = value;
  final aliases = [
    ...definition.forcing,
    ...definition.contextual,
  ]..sort((a, b) => b.length.compareTo(a.length));
  for (final alias in aliases) {
    result = result.replaceAll(
      RegExp('(^|\\s)${RegExp.escape(alias)}(\\s|\$)', caseSensitive: false),
      ' ',
    );
  }
  return result.replaceAll(RegExp(r'\s+'), ' ').trim();
}

SearchIntentDefinition? _searchIntentDefinition(
  String value, {
  required String context,
}) {
  final normalized = normalizeCategoryText(value);
  final normalizedContext = normalizeCategoryText(context);
  for (final definition in searchIntentDefinitions) {
    for (final alias in definition.forcing) {
      if (_containsIntentPhrase(normalized, normalizeCategoryText(alias))) {
        return definition;
      }
    }
    for (final alias in definition.contextual) {
      if (_containsIntentPhrase(normalized, normalizeCategoryText(alias)) &&
          _isContextualCafeSearch(normalizedContext)) {
        return definition;
      }
    }
  }
  return null;
}

bool _containsIntentPhrase(String value, String phrase) =>
    value == phrase ||
    RegExp('(^|\\s)${RegExp.escape(phrase)}(\\s|\$)').hasMatch(value);

bool _isContextualCafeSearch(String value) {
  final normalizedValue = _normalizeDigitsAndPercent(value).toLowerCase();
  final tokens = normalizedValue
      .split(RegExp(r'\s+'))
      .where((token) => token.isNotEmpty)
      .toSet();
  if (!tokens.contains('كافي')) return false;
  if (tokens.length == 1) return true;

  const sufficientContext = {
    'هذا',
    'العرض',
    'المبلغ',
    'السعر',
    'من',
    'التخفيضات'
  };
  if (tokens.any(sufficientContext.contains)) return false;

  const cafeContext = {
    'قهوة',
    'قهوه',
    'كافيه',
    'كوفي',
    'لاتيه',
    'كابتشينو',
    'مشروبات',
    'عصير',
    'حلويات',
    'مقهى',
    'مقاهي',
    'عروض',
    'عرض',
    'طرابلس',
    'بنغازي',
    'مصراتة',
    'مصراته',
    'الزاوية',
    'زاوية',
    'سبها',
    'البيضاء',
    'البيضا',
    'زليتن',
    'الخمس',
    'اجدابيا',
    'أجدابيا',
    'درنة',
    'قرقارش',
    'تاجوراء',
    'النوفليين',
    'الظهرة',
    'الليثي',
    'البركة',
    'الهواري',
    'الكويفية',
    'الصابري',
  };
  const locationPhrases = {
    'حي الأندلس',
    'حي الاندلس',
    'بن عاشور',
    'عين زارة',
    'سوق الجمعة',
    'زاوية الدهماني',
    'المدينة القديمة',
  };
  return tokens.any(cafeContext.contains) ||
      locationPhrases.any(
        (phrase) => RegExp('(^|\\s)${RegExp.escape(phrase)}(\\s|\$)')
            .hasMatch(normalizedValue),
      );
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
