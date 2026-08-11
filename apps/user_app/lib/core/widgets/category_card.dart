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
  });

  final MockCategory category;
  final bool selected;
  final bool compact;
  final bool flat;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final visual = categoryVisualForKey(category.icon);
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
