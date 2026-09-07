import 'package:affario_user_app/core/models/category_display_config.dart';
import 'package:affario_user_app/features/search/search_no_results_suggestions.dart';
import 'package:affario_user_app/features/search/search_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const cafes = CategoryFilterOption(
    categoryId: 'cafes',
    label: 'مقاهي',
    config: CategoryDisplayConfig(
      key: 'cafes',
      label: 'مقاهي',
      icon: Icons.local_cafe_outlined,
      backgroundColor: Colors.white,
      iconColor: Colors.black,
    ),
  );

  test('prioritizes active area and category relaxation', () {
    final suggestions = buildSearchNoResultsSuggestions(
      areaFilterActive: true,
      categoryFilterActive: true,
      relatedCategory: cafes,
      relatedCategoryAvailable: true,
    );

    expect(
      suggestions.map((suggestion) => suggestion.kind),
      [
        SearchNoResultsSuggestionKind.clearArea,
        SearchNoResultsSuggestionKind.clearCategory,
      ],
    );
  });

  test('suggests an available related category only when it is not active', () {
    final suggestions = buildSearchNoResultsSuggestions(
      areaFilterActive: false,
      categoryFilterActive: false,
      relatedCategory: cafes,
      relatedCategoryAvailable: true,
    );

    expect(
        suggestions.single.kind, SearchNoResultsSuggestionKind.exploreCategory);
    expect(suggestions.single.label, 'استكشف فئة مقاهي');
  });

  test('does not invent a category when none is safely available', () {
    final suggestions = buildSearchNoResultsSuggestions(
      areaFilterActive: false,
      categoryFilterActive: false,
      relatedCategory: null,
      relatedCategoryAvailable: false,
    );

    expect(suggestions.single.kind, SearchNoResultsSuggestionKind.browseAll);
  });

  test('uses browse fallback when area relaxation is not proven useful', () {
    final suggestions = buildSearchNoResultsSuggestions(
      areaFilterActive: false,
      categoryFilterActive: false,
      relatedCategory: null,
      relatedCategoryAvailable: false,
    );

    expect(suggestions.single.kind, SearchNoResultsSuggestionKind.browseAll);
  });

  test(
      'does not show a combined empty-state suggestion when either tab has results',
      () {
    expect(
      shouldShowLocationSpecificNoResults(
        offersLoading: false,
        storesLoading: false,
        offersEmpty: false,
        storesEmpty: true,
        error: null,
      ),
      isFalse,
    );
    expect(
      shouldShowLocationSpecificNoResults(
        offersLoading: false,
        storesLoading: false,
        offersEmpty: true,
        storesEmpty: false,
        error: null,
      ),
      isFalse,
    );
  });
}
