import 'package:flutter/material.dart';

import '../api/public_api_models.dart';
import '../../app/theme/app_colors.dart';

class SmartFacetPickerSheet extends StatefulWidget {
  const SmartFacetPickerSheet({
    super.key,
    required this.title,
    required this.allLabel,
    required this.allCount,
    required this.options,
    required this.selectedId,
    required this.icon,
    required this.onSelect,
    required this.onClear,
  });

  final String title;
  final String allLabel;
  final int allCount;
  final List<PublicFacetOption> options;
  final String? selectedId;
  final IconData icon;
  final ValueChanged<PublicFacetOption> onSelect;
  final VoidCallback onClear;

  @override
  State<SmartFacetPickerSheet> createState() => _SmartFacetPickerSheetState();
}

class _SmartFacetPickerSheetState extends State<SmartFacetPickerSheet> {
  bool _showUnavailable = false;

  @override
  Widget build(BuildContext context) {
    final available = widget.options.where((item) => item.count > 0).toList()
      ..sort((a, b) {
        final byCount = b.count.compareTo(a.count);
        return byCount != 0 ? byCount : a.name.compareTo(b.name);
      });
    final unavailable = widget.options.where((item) => item.count == 0).toList()
      ..sort((a, b) => a.name.compareTo(b.name));
    final visible = [
      ...available,
      if (_showUnavailable) ...unavailable,
    ];

    return SafeArea(
      child: ListView(
        padding: const EdgeInsets.all(18),
        shrinkWrap: true,
        children: [
          Text(
            widget.title,
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  color: AppColors.blueDark,
                  fontWeight: FontWeight.w900,
                ),
          ),
          const SizedBox(height: 10),
          ListTile(
            leading: const Icon(Icons.clear),
            title: Text(widget.allLabel),
            trailing: Text(
              '${widget.allCount}',
              style: const TextStyle(fontWeight: FontWeight.w900),
            ),
            selected: widget.selectedId == null,
            onTap: widget.onClear,
          ),
          for (final option in visible)
            ListTile(
              enabled: option.count > 0,
              leading: Icon(widget.icon),
              title: Text(
                option.name,
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                  color: option.count > 0 ? null : AppColors.muted,
                ),
              ),
              trailing: Text(
                '${option.count}',
                style: TextStyle(
                  fontWeight: FontWeight.w900,
                  color: option.count > 0 ? AppColors.blue : AppColors.muted,
                ),
              ),
              selected: widget.selectedId == option.id,
              onTap: option.count > 0 ? () => widget.onSelect(option) : null,
            ),
          if (unavailable.isNotEmpty)
            TextButton(
              onPressed: () =>
                  setState(() => _showUnavailable = !_showUnavailable),
              child: Text(
                _showUnavailable
                    ? 'إخفاء الخيارات غير المتاحة'
                    : 'إظهار الخيارات غير المتاحة (${unavailable.length})',
              ),
            ),
        ],
      ),
    );
  }
}
