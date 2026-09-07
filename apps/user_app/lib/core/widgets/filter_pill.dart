import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';

class FilterPill extends StatelessWidget {
  const FilterPill({
    super.key,
    required this.label,
    this.icon = Icons.tune,
    this.selected = false,
    this.onPressed,
  });

  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: OutlinedButton.icon(
        onPressed: onPressed,
        icon: Icon(icon, size: 16),
        label: Text(
          label,
          overflow: TextOverflow.ellipsis,
        ),
        style: OutlinedButton.styleFrom(
          foregroundColor: selected ? Colors.white : AppColors.blueDark,
          backgroundColor: selected ? AppColors.blue : Colors.white,
          side: BorderSide(color: selected ? AppColors.blue : AppColors.line),
          padding: const EdgeInsets.symmetric(horizontal: 8),
          minimumSize: const Size(0, 42),
        ),
      ),
    );
  }
}
