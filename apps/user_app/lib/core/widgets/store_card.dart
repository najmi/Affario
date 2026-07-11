import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../mock_data/mock_models.dart';

class StoreCard extends StatelessWidget {
  const StoreCard({
    super.key,
    required this.store,
    this.onTap,
  });

  final MockStore store;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              CircleAvatar(
                radius: 28,
                backgroundColor: AppColors.blue.withAlpha(16),
                child: Text(
                  _storeInitial(store.name),
                  style: const TextStyle(
                    color: AppColors.blue,
                    fontWeight: FontWeight.w900,
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      store.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      _storeMeta(store),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: AppColors.muted,
                          ),
                    ),
                  ],
                ),
              ),
              Icon(
                store.hasActiveDeals
                    ? Icons.local_offer_outlined
                    : Icons.info_outline,
                color: store.hasActiveDeals ? AppColors.red : AppColors.muted,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

String _storeInitial(String value) {
  final trimmed = value.trim();
  return trimmed.isEmpty ? '?' : trimmed.substring(0, 1);
}

String _storeMeta(MockStore store) {
  final parts = [
    store.category,
    store.area,
    store.branches > 0 ? '${store.branches} فروع' : null,
    store.activeOfferCount > 0 ? '${store.activeOfferCount} عروض نشطة' : null,
  ].whereType<String>().where((part) => part.trim().isNotEmpty).toList();
  if (parts.isEmpty) return 'بيانات المتجر غير مكتملة';
  return parts.join(' • ');
}
