import '../../core/models/category_display_config.dart';

enum SearchNoResultsSuggestionKind {
  clearArea,
  clearCategory,
  exploreCategory,
  browseAll,
}

class SearchNoResultsSuggestion {
  const SearchNoResultsSuggestion({
    required this.kind,
    required this.label,
  });

  final SearchNoResultsSuggestionKind kind;
  final String label;
}

List<SearchNoResultsSuggestion> buildSearchNoResultsSuggestions({
  required bool areaFilterActive,
  required bool categoryFilterActive,
  required CategoryFilterOption? relatedCategory,
  required bool relatedCategoryAvailable,
}) {
  final suggestions = <SearchNoResultsSuggestion>[];
  if (areaFilterActive) {
    suggestions.add(const SearchNoResultsSuggestion(
      kind: SearchNoResultsSuggestionKind.clearArea,
      label: 'البحث في كل المناطق',
    ));
  }
  if (categoryFilterActive) {
    suggestions.add(const SearchNoResultsSuggestion(
      kind: SearchNoResultsSuggestionKind.clearCategory,
      label: 'عرض النتائج في كل الفئات',
    ));
  }
  if (!categoryFilterActive &&
      relatedCategory != null &&
      relatedCategoryAvailable) {
    suggestions.add(SearchNoResultsSuggestion(
      kind: SearchNoResultsSuggestionKind.exploreCategory,
      label: 'استكشف فئة ${relatedCategory.label}',
    ));
  }
  if (suggestions.isEmpty) {
    suggestions.add(const SearchNoResultsSuggestion(
      kind: SearchNoResultsSuggestionKind.browseAll,
      label: 'استكشف كل العروض',
    ));
  }
  return suggestions.take(3).toList(growable: false);
}
