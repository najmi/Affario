import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:affario_user_app/core/models/category_display_config.dart';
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

  test('Home category counts preserve nonzero and true zero backend values', () {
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
      categories.singleWhere((category) => category.id == cafesId).activeOffersCount,
      7,
    );
    expect(
      categories
          .singleWhere((category) => category.id == restaurantsId)
          .activeOffersCount,
      0,
    );
  });

  test('all count sums unique backend categories without altering mappings', () {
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
      (category) => category.id == matchingBackendCategoryId(cafes, cityCategories),
    );
    final areaCafe = areaCategories.singleWhere(
      (category) => category.id == matchingBackendCategoryId(cafes, areaCategories),
    );

    expect(cityCafe.activeOffersCount, 1);
    expect(areaCafe.activeOffersCount, 4);
  });
}
