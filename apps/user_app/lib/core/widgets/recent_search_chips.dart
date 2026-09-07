import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';

class RecentSearchChips extends StatelessWidget {
  const RecentSearchChips({
    super.key,
    required this.queries,
    required this.onQueryTap,
    required this.onRemove,
    this.maxVisible = 6,
  });

  final List<String> queries;
  final ValueChanged<String> onQueryTap;
  final ValueChanged<String> onRemove;
  final int maxVisible;

  @override
  Widget build(BuildContext context) {
    final visible = queries.take(maxVisible).toList(growable: false);
    if (visible.isEmpty) return const SizedBox.shrink();
    return Directionality(
      textDirection: TextDirection.rtl,
      child: SizedBox(
        height: 34,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          itemCount: visible.length,
          separatorBuilder: (_, __) => const SizedBox(width: 7),
          itemBuilder: (context, index) {
            final query = visible[index];
            return Material(
              color: AppColors.blueDark.withAlpha(10),
              borderRadius: BorderRadius.circular(999),
              child: InkWell(
                borderRadius: BorderRadius.circular(999),
                onTap: () => onQueryTap(query),
                child: Padding(
                  padding: const EdgeInsetsDirectional.only(start: 8, end: 4),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 116),
                        child: Text(
                          query,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.labelMedium?.copyWith(
                                color: AppColors.blueDark,
                                fontWeight: FontWeight.w800,
                              ),
                        ),
                      ),
                      IconButton(
                        key: ValueKey('recent-search-remove-$query'),
                        tooltip: 'إزالة $query',
                        visualDensity: VisualDensity.compact,
                        iconSize: 16,
                        padding: EdgeInsets.zero,
                        constraints: const BoxConstraints.tightFor(
                          width: 26,
                          height: 26,
                        ),
                        onPressed: () => onRemove(query),
                        icon: const Icon(Icons.close_rounded),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}
