import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../mock_data/mock_models.dart';
import '../utils/distance_formatter.dart';
import 'store_logo_avatar.dart';
import '../utils/arabic_count.dart';

class StoreCard extends StatelessWidget {
  const StoreCard({
    super.key,
    required this.store,
    this.onTap,
    this.showDistance = false,
  });

  final MockStore store;
  final VoidCallback? onTap;
  final bool showDistance;

  @override
  Widget build(BuildContext context) {
    final distance = showDistance ? formatDistanceKm(store.distanceKm) : null;
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Column(
          children: [
            if (store.coverCardImageUrl != null)
              _StoreCardCover(url: store.coverCardImageUrl!),
            Padding(
              padding: const EdgeInsets.all(14),
              child: Row(
                children: [
                  StoreLogoAvatar(
                    storeName: store.name,
                    imageUrl: store.logoThumbnailUrl ?? store.logoImageUrl,
                    size: 56,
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
                          style:
                              Theme.of(context).textTheme.titleMedium?.copyWith(
                                    fontWeight: FontWeight.w800,
                                  ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          _storeMeta(store),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style:
                              Theme.of(context).textTheme.bodySmall?.copyWith(
                                    color: AppColors.muted,
                                  ),
                        ),
                        if (distance != null) ...[
                          const SizedBox(height: 5),
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.near_me_outlined,
                                size: 15,
                                color: AppColors.muted,
                              ),
                              const SizedBox(width: 4),
                              Flexible(
                                child: Text(
                                  distance,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: Theme.of(context)
                                      .textTheme
                                      .bodySmall
                                      ?.copyWith(
                                        color: AppColors.muted,
                                        fontWeight: FontWeight.w800,
                                      ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ],
                    ),
                  ),
                  Icon(
                    store.hasActiveDeals
                        ? Icons.local_offer_outlined
                        : Icons.info_outline,
                    color:
                        store.hasActiveDeals ? AppColors.red : AppColors.muted,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _StoreCardCover extends StatefulWidget {
  const _StoreCardCover({required this.url});
  final String url;

  @override
  State<_StoreCardCover> createState() => _StoreCardCoverState();
}

class _StoreCardCoverState extends State<_StoreCardCover> {
  var _failed = false;

  @override
  Widget build(BuildContext context) {
    if (_failed) return const SizedBox.shrink();
    return SizedBox(
      height: 54,
      width: double.infinity,
      child: Image.network(
        widget.url,
        fit: BoxFit.cover,
        errorBuilder: (_, __, ___) {
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (mounted) setState(() => _failed = true);
          });
          return const SizedBox.shrink();
        },
      ),
    );
  }
}

String _storeMeta(MockStore store) {
  final parts = [
    store.category,
    store.area,
    store.branches > 1 ? arabicCount(store.branches, branchCountForms) : null,
    store.activeOfferCount > 0
        ? arabicCount(store.activeOfferCount, activeOfferCountForms)
        : null,
  ].whereType<String>().where((part) => part.trim().isNotEmpty).toList();
  if (parts.isEmpty) return 'بيانات المتجر غير مكتملة';
  return parts.join(' • ');
}
