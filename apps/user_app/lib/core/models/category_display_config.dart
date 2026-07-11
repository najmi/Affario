import 'package:flutter/material.dart';

import '../api/public_api_models.dart';

class CategoryDisplayConfig {
  const CategoryDisplayConfig({
    required this.key,
    required this.label,
    required this.icon,
    required this.backgroundColor,
    required this.iconColor,
    this.aliases = const [],
  });

  final String key;
  final String label;
  final IconData icon;
  final Color backgroundColor;
  final Color iconColor;
  final List<String> aliases;
}

class CategoryFilterOption {
  const CategoryFilterOption({
    required this.categoryId,
    required this.label,
    required this.config,
  });

  final String categoryId;
  final String label;
  final CategoryDisplayConfig config;
}

const _navy = Color(0xFF0B2A66);
const _blue = Color(0xFF155EEF);
const _red = Color(0xFFE11D48);
const _green = Color(0xFF10B981);
const _gold = Color(0xFFF59E0B);
const _purple = Color(0xFF7C3AED);

const _bluePastel = Color(0xFFEEF3FF);
const _redPastel = Color(0xFFFDECEF);
const _greenPastel = Color(0xFFEEF8F2);
const _yellowPastel = Color(0xFFFFF7DF);
const _purplePastel = Color(0xFFF3EEFF);

const affarioCategoryVisuals = <CategoryDisplayConfig>[
  CategoryDisplayConfig(
    key: 'all',
    label: 'الكل',
    icon: Icons.grid_view_rounded,
    backgroundColor: _bluePastel,
    iconColor: _blue,
    aliases: ['grid', 'كل', 'كل الفئات'],
  ),
  CategoryDisplayConfig(
    key: 'cafes',
    label: 'مقاهي',
    icon: Icons.local_cafe_outlined,
    backgroundColor: _bluePastel,
    iconColor: _navy,
    aliases: ['coffee', 'cafe', 'cafes', 'قهوة', 'كافيه', 'كوفي'],
  ),
  CategoryDisplayConfig(
    key: 'restaurants',
    label: 'مطاعم',
    icon: Icons.restaurant_menu_outlined,
    backgroundColor: _redPastel,
    iconColor: _red,
    aliases: ['restaurant', 'restaurants', 'food', 'أكل', 'اكل', 'مطعم'],
  ),
  CategoryDisplayConfig(
    key: 'daily_shopping',
    label: 'تسوق يومي',
    icon: Icons.shopping_basket_outlined,
    backgroundColor: _greenPastel,
    iconColor: _green,
    aliases: [
      'daily',
      'cart',
      'shopping',
      'market',
      'سوبرماركت',
      'سوبر ماركت',
      'بقالة',
      'مواد غذائية',
      'تموين',
      'منظفات',
      'احتياجات يومية',
    ],
  ),
  CategoryDisplayConfig(
    key: 'health_pharmacy',
    label: 'صحة وصيدليات',
    icon: Icons.local_pharmacy_outlined,
    backgroundColor: _bluePastel,
    iconColor: _blue,
    aliases: [
      'health',
      'pharmacy',
      'صيدليات',
      'صيدلية',
      'صحة',
      'دواء',
      'أدوية',
      'ادوية',
    ],
  ),
  CategoryDisplayConfig(
    key: 'beauty_care',
    label: 'جمال وعناية',
    icon: Icons.spa_outlined,
    backgroundColor: _redPastel,
    iconColor: _red,
    aliases: ['beauty', 'care', 'جمال', 'عناية', 'صالون', 'مكياج', 'عطور'],
  ),
  CategoryDisplayConfig(
    key: 'bakery_sweets',
    label: 'حلويات ومخابز',
    icon: Icons.cake_outlined,
    backgroundColor: _yellowPastel,
    iconColor: _gold,
    aliases: [
      'bakery',
      'sweets',
      'حلويات',
      'مخابز',
      'مخبز',
      'كيك',
      'معجنات',
    ],
  ),
  CategoryDisplayConfig(
    key: 'fashion',
    label: 'ملابس وأناقة',
    icon: Icons.checkroom_outlined,
    backgroundColor: _purplePastel,
    iconColor: _purple,
    aliases: [
      'clothes',
      'fashion',
      'ملابس',
      'أناقة',
      'اناقه',
      'أحذية',
      'احذية',
      'شنط',
    ],
  ),
  CategoryDisplayConfig(
    key: 'electronics',
    label: 'إلكترونيات',
    icon: Icons.headphones_outlined,
    backgroundColor: _bluePastel,
    iconColor: _navy,
    aliases: [
      'electronics',
      'الكترونيات',
      'إلكترونيات',
      'سماعات',
      'تلفزيون',
      'tv',
      'headphones',
    ],
  ),
  CategoryDisplayConfig(
    key: 'mobile_computer',
    label: 'موبايل وكمبيوتر',
    icon: Icons.devices_outlined,
    backgroundColor: _bluePastel,
    iconColor: _blue,
    aliases: [
      'mobile',
      'computer',
      'laptop',
      'موبايل',
      'هاتف',
      'كمبيوتر',
      'لابتوب',
      'لاب توب',
    ],
  ),
  CategoryDisplayConfig(
    key: 'home_appliances',
    label: 'أجهزة منزلية',
    icon: Icons.kitchen_outlined,
    backgroundColor: _greenPastel,
    iconColor: _green,
    aliases: [
      'appliances',
      'أجهزة منزلية',
      'اجهزة منزلية',
      'غسالة',
      'ثلاجة',
      'فرن',
      'مكيف',
    ],
  ),
  CategoryDisplayConfig(
    key: 'home',
    label: 'للبيت',
    icon: Icons.chair_outlined,
    backgroundColor: _yellowPastel,
    iconColor: _gold,
    aliases: ['home', 'بيت', 'منزل', 'أثاث', 'اثاث', 'ديكور', 'مفروشات'],
  ),
  CategoryDisplayConfig(
    key: 'services',
    label: 'خدمات',
    icon: Icons.support_agent_outlined,
    backgroundColor: _bluePastel,
    iconColor: _navy,
    aliases: ['service', 'services', 'خدمة', 'خدمات'],
  ),
  CategoryDisplayConfig(
    key: 'cars',
    label: 'سيارات',
    icon: Icons.directions_car_outlined,
    backgroundColor: _bluePastel,
    iconColor: _blue,
    aliases: [
      'car',
      'auto',
      'سيارات',
      'سيارة',
      'زيوت',
      'إطارات',
      'اطارات',
      'غسيل سيارات',
    ],
  ),
  CategoryDisplayConfig(
    key: 'fitness',
    label: 'رياضة ولياقة',
    icon: Icons.fitness_center_outlined,
    backgroundColor: _greenPastel,
    iconColor: _green,
    aliases: ['رياضة', 'لياقة', 'sport', 'fitness', 'gym', 'جيم', 'نادي'],
  ),
  CategoryDisplayConfig(
    key: 'entertainment',
    label: 'ترفيه وتجارب',
    icon: Icons.local_activity_outlined,
    backgroundColor: _redPastel,
    iconColor: _red,
    aliases: [
      'ترفيه',
      'تجارب',
      'entertainment',
      'ألعاب',
      'العاب',
      'سينما',
      'فعاليات',
    ],
  ),
  CategoryDisplayConfig(
    key: 'education',
    label: 'تعليم ودورات',
    icon: Icons.school_outlined,
    backgroundColor: _bluePastel,
    iconColor: _navy,
    aliases: ['تعليم', 'دورات', 'courses', 'كورس', 'مدرسة', 'تدريب'],
  ),
  CategoryDisplayConfig(
    key: 'pets',
    label: 'حيوانات أليفة',
    icon: Icons.pets_outlined,
    backgroundColor: _greenPastel,
    iconColor: _green,
    aliases: ['حيوانات', 'أليفة', 'اليفة', 'pets', 'قطط', 'كلاب'],
  ),
];

CategoryDisplayConfig categoryVisualForKey(String key) {
  final normalized = normalizeCategoryText(key);
  for (final config in affarioCategoryVisuals) {
    if (normalizeCategoryText(config.key) == normalized ||
        normalizeCategoryText(config.label) == normalized ||
        config.aliases
            .any((alias) => normalizeCategoryText(alias) == normalized)) {
      return config;
    }
  }
  return affarioCategoryVisuals.first;
}

CategoryDisplayConfig? categoryVisualForSearchText(String value) {
  final normalized = normalizeCategoryText(value);
  if (normalized.isEmpty) return null;
  final candidates = affarioCategoryVisuals.skip(1).toList(growable: false);
  for (final config in candidates) {
    final aliases = [
      config.label,
      config.key,
      ...config.aliases,
    ]..sort((a, b) => normalizeCategoryText(b)
        .length
        .compareTo(normalizeCategoryText(a).length));
    for (final alias in aliases) {
      final normalizedAlias = normalizeCategoryText(alias);
      if (normalizedAlias.isEmpty) continue;
      if (_containsCategoryPhrase(normalized, normalizedAlias)) return config;
    }
  }
  return null;
}

String removeCategorySearchTerms(String value, CategoryDisplayConfig config) {
  var result = value;
  final aliases = [
    config.label,
    config.key,
    ...config.aliases,
  ]..sort((a, b) => b.length.compareTo(a.length));
  for (final alias in aliases) {
    if (alias.trim().isEmpty) continue;
    result = result.replaceAll(
      RegExp('(^|\\s)${RegExp.escape(alias)}(\\s|\$)', caseSensitive: false),
      ' ',
    );
  }
  return result.replaceAll(RegExp(r'\s+'), ' ').trim();
}

String approvedCategoryLabelFromRaw(String? value) {
  if (value == null || value.trim().isEmpty) return '';
  final config =
      categoryVisualForSearchText(value) ?? categoryVisualForKey(value);
  if (config.key == 'all') return value;
  return config.label;
}

String? matchingBackendCategoryId(
  CategoryDisplayConfig config,
  List<Category> categories,
) {
  for (final category in categories) {
    if (_categoryMatchesConfigExactly(category, config)) return category.id;
  }
  for (final category in categories) {
    if (categoryMatchesConfig(category, config)) return category.id;
  }
  return null;
}

bool _categoryMatchesConfigExactly(
  Category category,
  CategoryDisplayConfig config,
) {
  final values = [
    category.nameAr,
    category.slug,
    category.icon,
  ]
      .whereType<String>()
      .map(normalizeCategoryText)
      .where((value) => value.isNotEmpty);

  final aliases = [
    config.label,
    config.key,
    ...config.aliases,
  ].map(normalizeCategoryText).where((value) => value.isNotEmpty).toList();

  for (final value in values) {
    for (final alias in aliases) {
      if (value == alias) return true;
    }
  }
  return false;
}

bool categoryMatchesConfig(Category category, CategoryDisplayConfig config) {
  final values = [
    category.nameAr,
    category.slug,
    category.icon,
  ]
      .whereType<String>()
      .map(normalizeCategoryText)
      .where((value) => value.isNotEmpty);

  final aliases = [
    config.label,
    config.key,
    ...config.aliases,
    ..._backendBucketAliasesForKey(config.key),
  ].map(normalizeCategoryText).where((value) => value.isNotEmpty).toList();

  for (final value in values) {
    for (final alias in aliases) {
      if (value.contains(alias) || alias.contains(value)) return true;
    }
  }
  return false;
}

List<String> _backendBucketAliasesForKey(String key) {
  const food = ['مطاعم ومقاهي', 'restaurants-cafes', 'food'];
  const shopping = ['تسوق', 'shopping', 'retail'];
  const services = ['ترفيه وخدمات', 'services', 'entertainment-services'];

  if (const {'cafes', 'restaurants', 'bakery_sweets'}.contains(key)) {
    return food;
  }
  if (const {
    'daily_shopping',
    'health_pharmacy',
    'beauty_care',
    'fashion',
    'electronics',
    'mobile_computer',
    'home_appliances',
    'home',
  }.contains(key)) {
    return shopping;
  }
  if (const {
    'services',
    'cars',
    'fitness',
    'entertainment',
    'education',
    'pets',
  }.contains(key)) {
    return services;
  }
  return const [];
}

List<CategoryFilterOption> buildCategoryFilterOptions(
    List<Category> categories) {
  final options = <CategoryFilterOption>[];
  final usedCategoryIds = <String>{};
  for (final config in affarioCategoryVisuals.skip(1)) {
    final categoryId = matchingBackendCategoryId(config, categories);
    if (categoryId == null || categoryId.isEmpty) continue;
    if (!usedCategoryIds.add(categoryId)) continue;
    options.add(
      CategoryFilterOption(
        categoryId: categoryId,
        label: config.label,
        config: config,
      ),
    );
  }
  return options;
}

String normalizeCategoryText(String value) {
  return value
      .toLowerCase()
      .replaceAll('أ', 'ا')
      .replaceAll('إ', 'ا')
      .replaceAll('آ', 'ا')
      .replaceAll('ى', 'ي')
      .replaceAll('ة', 'ه')
      .replaceAll('ؤ', 'و')
      .replaceAll('ئ', 'ي')
      .replaceAll('-', ' ')
      .replaceAll('_', ' ')
      .replaceAll(RegExp(r'\s+'), ' ')
      .trim();
}

bool _containsCategoryPhrase(String value, String phrase) {
  if (value == phrase) return true;
  return RegExp('(^|\\s)${RegExp.escape(phrase)}(\\s|\$)').hasMatch(value);
}
