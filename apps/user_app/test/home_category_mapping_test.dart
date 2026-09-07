import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/models/category_display_config.dart';
import 'package:affario_user_app/core/models/search_intent.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  List<Category> categoriesWithCounts(List<int> counts) {
    return [
      for (var index = 0; index < affarioCategoryVisuals.length - 1; index++)
        Category(
          id: 'category-$index',
          nameAr: 'فئة $index',
          slug: affarioCategoryVisuals[index + 1].backendSlug,
          activeOffersCount: counts[index],
        ),
    ];
  }

  test('each Home category resolves its explicit backend slug', () {
    final categories = categoriesWithCounts(
      List<int>.generate(
        affarioCategoryVisuals.length - 1,
        (index) => index + 1,
      ),
    );

    for (var index = 1; index < affarioCategoryVisuals.length; index++) {
      expect(affarioCategoryVisuals[index].backendSlug, isNotNull);
      expect(
        matchingBackendCategoryId(affarioCategoryVisuals[index], categories),
        'category-${index - 1}',
      );
    }
  });

  test('category filter options preserve authoritative backend order', () {
    final categories = [
      Category(id: 'electronics', nameAr: 'إلكترونيات', slug: 'electronics'),
      Category(id: 'cafes', nameAr: 'مقاهي', slug: 'cafes'),
      Category(id: 'restaurants', nameAr: 'مطاعم', slug: 'restaurants'),
    ];

    expect(
      buildCategoryFilterOptions(categories).map((option) => option.categoryId),
      ['electronics', 'cafes', 'restaurants'],
    );
  });

  test('Home, Offers, Stores, and generic Search share backend category order',
      () {
    final categories = [
      Category(id: 'restaurants', nameAr: 'مطاعم', slug: 'restaurants'),
      Category(id: 'cafes', nameAr: 'مقاهي', slug: 'cafes'),
      Category(id: 'electronics', nameAr: 'إلكترونيات', slug: 'electronics'),
    ];
    final ids = buildCategoryFilterOptions(categories)
        .map((option) => option.categoryId)
        .toList();

    expect(ids, ['restaurants', 'cafes', 'electronics']);
    expect(SearchIntent.parse('مقهى').categoryConfig?.key, 'cafes');
  });

  test('Home category counts preserve nonzero and true zero backend values',
      () {
    final categories = categoriesWithCounts([
      7,
      0,
      ...List<int>.filled(affarioCategoryVisuals.length - 3, 3),
    ]);

    final cafesId = matchingBackendCategoryId(
      affarioCategoryVisuals[1],
      categories,
    );
    final restaurantsId = matchingBackendCategoryId(
      affarioCategoryVisuals[2],
      categories,
    );

    expect(
      categories
          .singleWhere((category) => category.id == cafesId)
          .activeOffersCount,
      7,
    );
    expect(
      categories
          .singleWhere((category) => category.id == restaurantsId)
          .activeOffersCount,
      0,
    );
  });

  test('all count sums unique backend categories without altering mappings',
      () {
    final categories = [
      ...categoriesWithCounts(
        List<int>.filled(affarioCategoryVisuals.length - 1, 2),
      ),
      const Category(
        id: 'unmapped-category',
        nameAr: 'فئة غير معروضة',
        slug: 'unmapped',
        activeOffersCount: 5,
      ),
    ];
    final uniqueIds = <String>{};
    final allCount = categories.fold<int>(
      0,
      (total, category) => uniqueIds.add(category.id)
          ? total + category.activeOffersCount
          : total,
    );

    expect(allCount, (affarioCategoryVisuals.length - 1) * 2 + 5);
    expect(
      matchingBackendCategoryId(affarioCategoryVisuals[1], categories),
      'category-0',
    );
  });

  test('a new location response resolves its own category counts', () {
    final cityCategories = categoriesWithCounts(
      List<int>.filled(affarioCategoryVisuals.length - 1, 1),
    );
    final areaCategories = categoriesWithCounts([
      4,
      ...List<int>.filled(affarioCategoryVisuals.length - 2, 0),
    ]);
    final cafes = affarioCategoryVisuals[1];

    final cityCafe = cityCategories.singleWhere(
      (category) =>
          category.id == matchingBackendCategoryId(cafes, cityCategories),
    );
    final areaCafe = areaCategories.singleWhere(
      (category) =>
          category.id == matchingBackendCategoryId(cafes, areaCategories),
    );

    expect(cityCafe.activeOffersCount, 1);
    expect(areaCafe.activeOffersCount, 4);
  });

  test('primary category consumers preserve canonical category order', () {
    final categories = [
      const Category(id: 'cafe', nameAr: 'Cafe', slug: 'cafes'),
      const Category(
          id: 'restaurant', nameAr: 'Restaurant', slug: 'restaurants'),
      const Category(id: 'daily', nameAr: 'Daily', slug: 'daily-shopping'),
      const Category(id: 'health', nameAr: 'Health', slug: 'health-pharmacy'),
    ];

    final fullOrder = buildCategoryFilterOptions(categories)
        .map((option) => option.categoryId)
        .toList();
    final storesSubset = buildCategoryFilterOptions([
      categories[1],
      categories[3],
    ]).map((option) => option.categoryId).toList();

    expect(fullOrder, ['cafe', 'restaurant', 'daily', 'health']);
    expect(storesSubset, ['restaurant', 'health']);
  });

  test('category facets retain canonical order while keeping their counts', () {
    final options = buildCategoryFilterOptions(const [
      Category(id: 'cafe', nameAr: 'Cafe', slug: 'cafes'),
      Category(id: 'restaurant', nameAr: 'Restaurant', slug: 'restaurants'),
      Category(id: 'daily', nameAr: 'Daily', slug: 'daily-shopping'),
    ]);
    const facets = [
      PublicFacetOption(id: 'restaurant', name: 'Restaurants', count: 5),
      PublicFacetOption(id: 'daily', name: 'Daily', count: 1),
      PublicFacetOption(id: 'cafe', name: 'Cafes', count: 2),
    ];

    final ordered = orderCategoryFacetsCanonically(facets, options);

    expect(ordered.map((facet) => facet.id), ['cafe', 'restaurant', 'daily']);
    expect(ordered.map((facet) => facet.count), [2, 5, 1]);
  });

  test(
      'new taxonomy categories resolve their shared slugs and cross-free health icon',
      () {
    final stationery = affarioCategoryVisuals.singleWhere(
      (config) => config.key == 'stationery_office',
    );
    final motherBaby = affarioCategoryVisuals.singleWhere(
      (config) => config.key == 'mother_baby',
    );
    final health = affarioCategoryVisuals.singleWhere(
      (config) => config.key == 'health_pharmacy',
    );
    final options = buildCategoryFilterOptions(const [
      Category(
          id: 'stationery',
          nameAr: 'قرطاسية وأدوات مكتبية',
          slug: 'stationery-office'),
      Category(id: 'mother-baby', nameAr: 'أم وطفل', slug: 'mother-baby'),
    ]);

    expect(stationery.backendSlug, 'stationery-office');
    expect(motherBaby.backendSlug, 'mother-baby');
    expect(health.icon, Icons.vaccines_outlined);
    expect(options.map((option) => option.categoryId),
        ['stationery', 'mother-baby']);
  });
}
