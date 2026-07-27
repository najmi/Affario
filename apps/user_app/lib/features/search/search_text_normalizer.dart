import '../../core/search/unified_search.dart';

class SearchTextNormalizer {
  static String normalize(String value) =>
      UnifiedSearchNormalizer.normalize(value);

  static int? percentThreshold(String value) {
    final normalized = normalize(value);
    final match =
        RegExp(r'^(?:%\s*)?(\d{1,3})(?:\s*%)?$').firstMatch(normalized);
    final parsed = int.tryParse(match?.group(1) ?? '');
    return parsed != null && parsed >= 1 && parsed <= 100 ? parsed : null;
  }
}
