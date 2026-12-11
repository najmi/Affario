import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../../core/models/category_display_config.dart';

/// Approved Home artwork, used in debug, profile, and release.
class HomeCategoryIcon extends StatelessWidget {
  const HomeCategoryIcon({
    super.key,
    required this.categoryKey,
    required this.fallback,
  });

  final String categoryKey;
  final Widget fallback;

  static String? assetFor(String key) {
    if (!affarioCategoryVisuals.any((visual) => visual.key == key)) return null;
    return 'assets/icons/category_$key.svg';
  }

  @override
  Widget build(BuildContext context) {
    final asset = assetFor(categoryKey);
    if (asset == null) return fallback;
    return SvgPicture.asset(
      asset,
      key: ValueKey('home-category-icon-$categoryKey'),
      width: 38,
      height: 38,
      fit: BoxFit.contain,
      excludeFromSemantics: true,
      placeholderBuilder: (_) => fallback,
      errorBuilder: (_, __, ___) => fallback,
    );
  }
}
