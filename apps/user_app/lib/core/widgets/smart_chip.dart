import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';

class SmartChip extends StatelessWidget {
  const SmartChip({
    super.key,
    required this.label,
    this.selected = false,
    this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(999),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
          decoration: BoxDecoration(
            color: selected ? AppColors.blue : Colors.white,
            borderRadius: BorderRadius.circular(999),
            border: Border.all(
              color: selected ? AppColors.blue : AppColors.blue.withAlpha(38),
            ),
            boxShadow: selected
                ? [
                    BoxShadow(
                      color: AppColors.blue.withAlpha(42),
                      blurRadius: 12,
                      offset: const Offset(0, 6),
                    ),
                  ]
                : null,
          ),
          child: Text(
            label,
            style: Theme.of(context).textTheme.labelLarge?.copyWith(
                  color: selected ? Colors.white : AppColors.blueDark,
                  fontWeight: FontWeight.w800,
                ),
          ),
        ),
      ),
    );
  }
}
