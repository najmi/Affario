import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../mock_data/mock_models.dart';
import '../models/category_display_config.dart';

class CategoryCard extends StatelessWidget {
  const CategoryCard({
    super.key,
    required this.category,
    this.selected = false,
    this.compact = false,
    this.flat = false,
    this.onTap,
    this.iconOverride,
  });

  final MockCategory category;
  final bool selected;
  final bool compact;
  final bool flat;
  final VoidCallback? onTap;

  /// Optional artwork for the compact, flat Home row; other layouts ignore it.
  final Widget? iconOverride;

  @override
  Widget build(BuildContext context) {
    final visual = categoryVisualForKey(category.icon);
    if (compact && flat) {
      const selectedColor = Color(0xFF0F766E);
      const itemRadius = BorderRadius.all(Radius.circular(14));

      return Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: itemRadius,
          onTap: onTap,
          child: SizedBox(
            height: 86,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 1),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.start,
                children: [
                  SizedBox(
                    width: 62,
                    height: 46,
                    child: Stack(
                      clipBehavior: Clip.none,
                      children: [
                        Center(
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 160),
                            width: 46,
                            height: 46,
                            decoration: BoxDecoration(
                              color: selected
                                  ? selectedColor.withAlpha(48)
                                  : visual.backgroundColor,
                              shape: BoxShape.circle,
                            ),
                            child: iconOverride == null
                                ? Icon(
                                    visual.icon,
                                    color: selected
                                        ? selectedColor
                                        : visual.iconColor,
                                    size: 24,
                                  )
                                : Center(
                                    child: SizedBox.square(
                                      dimension: 38,
                                      child: iconOverride,
                                    ),
                                  ),
                          ),
                        ),
                        if (category.activeOffersCount != null)
                          PositionedDirectional(
                            top: -2,
                            end: -12,
                            child: SizedBox(
                              key: ValueKey(
                                'category-count-${category.icon}',
                              ),
                              width: 24,
                              height: 18,
                              child: DecoratedBox(
                                decoration: BoxDecoration(
                                  color: selected
                                      ? selectedColor
                                      : visual.iconColor,
                                  borderRadius: BorderRadius.circular(999),
                                  border: Border.all(
                                    color: Colors.white,
                                    width: 1.5,
                                  ),
                                ),
                                child: Center(
                                  child: Text(
                                    '${category.activeOffersCount}',
                                    textAlign: TextAlign.center,
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 9,
                                      fontWeight: FontWeight.w900,
                                      height: 1,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 4),
                  SizedBox(
                    height: 28,
                    child: Stack(
                      children: [
                        Positioned.fill(
                          child: Text(
                            category.name,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            textAlign: TextAlign.center,
                            textScaler: MediaQuery.textScalerOf(context)
                                .clamp(maxScaleFactor: 1.12),
                            style: Theme.of(context)
                                .textTheme
                                .labelSmall
                                ?.copyWith(
                                  color:
                                      selected ? selectedColor : AppColors.ink,
                                  fontWeight: selected
                                      ? FontWeight.w900
                                      : FontWeight.w700,
                                  height: 1.08,
                                ),
                          ),
                        ),
                        if (selected)
                          const Align(
                            alignment: Alignment.bottomCenter,
                            child: SizedBox(
                              width: 16,
                              height: 2,
                              child: DecoratedBox(
                                decoration: BoxDecoration(
                                  color: selectedColor,
                                  borderRadius:
                                      BorderRadius.all(Radius.circular(999)),
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }
    final radius = BorderRadius.circular(compact ? 20 : 22);

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: radius,
        border: Border.all(
          color: selected ? visual.iconColor.withAlpha(150) : AppColors.line,
          width: selected ? 1.5 : 1,
        ),
        boxShadow: flat
            ? null
            : [
                BoxShadow(
                  color: selected
                      ? visual.iconColor.withAlpha(28)
                      : AppColors.blue.withAlpha(12),
                  blurRadius: selected ? 20 : 16,
                  offset: const Offset(0, 8),
                ),
              ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: radius,
          onTap: onTap,
          child: Padding(
            padding: EdgeInsets.symmetric(
              horizontal: compact ? 6 : 12,
              vertical: compact ? 8 : 14,
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Container(
                      width: compact ? 48 : 56,
                      height: compact ? 48 : 56,
                      decoration: BoxDecoration(
                        color: visual.backgroundColor,
                        shape: BoxShape.circle,
                      ),
                      child: Icon(visual.icon,
                          color: visual.iconColor, size: compact ? 25 : 30),
                    ),
                    if (category.activeOffersCount != null)
                      PositionedDirectional(
                        top: -5,
                        end: -8,
                        child: Container(
                          constraints:
                              const BoxConstraints(minWidth: 20, minHeight: 20),
                          padding: const EdgeInsets.symmetric(
                              horizontal: 5, vertical: 2),
                          decoration: BoxDecoration(
                              color: visual.iconColor,
                              borderRadius: BorderRadius.circular(999),
                              border:
                                  Border.all(color: Colors.white, width: 2)),
                          child: Text('${category.activeOffersCount}',
                              textAlign: TextAlign.center,
                              style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 10,
                                  fontWeight: FontWeight.w900,
                                  height: 1)),
                        ),
                      ),
                  ],
                ),
                SizedBox(height: compact ? 7 : 10),
                Flexible(
                  child: Text(
                    category.name,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    textAlign: TextAlign.center,
                    textScaler: MediaQuery.textScalerOf(context)
                        .clamp(maxScaleFactor: compact ? 1.18 : 1.4),
                    style: (compact
                            ? Theme.of(context).textTheme.labelMedium
                            : Theme.of(context).textTheme.titleMedium)
                        ?.copyWith(
                      color: AppColors.ink,
                      fontWeight: FontWeight.w900,
                      height: 1.08,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
