import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../mock_data/mock_models.dart';
import 'affario_network_image.dart';
import 'favorite_action_button.dart';
import 'offer_navigation_action.dart';
import 'offer_impression.dart';
import 'store_logo_avatar.dart';
import '../utils/distance_formatter.dart';
import '../utils/offer_status_cue.dart';

class DealCard extends StatelessWidget {
  const DealCard({
    super.key,
    required this.deal,
    this.onTap,
    this.showDistance = false,
  });

  final MockDeal deal;
  final VoidCallback? onTap;
  final bool showDistance;

  @override
  Widget build(BuildContext context) {
    if (deal.status != null && deal.status != 'active') return _buildCard(context);
    return OfferImpression(offerId: deal.id, child: _buildCard(context));
  }

  Widget _buildCard(BuildContext context) {
    final unavailableLabel = _unavailableLabel(deal.status);
    final isUnavailable = unavailableLabel != null;
    final distance = showDistance ? formatDistanceKm(deal.distanceKm) : null;
    return Container(
      decoration: BoxDecoration(
        color: isUnavailable ? AppColors.surface : Colors.white,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: AppColors.line),
        boxShadow: [
          BoxShadow(
            color: AppColors.blue.withAlpha(18),
            blurRadius: 22,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(22),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _DealImage(
                  deal: deal,
                  discountLabel: isUnavailable ? '' : deal.discountLabel,
                  imageUrl: deal.imageUrl,
                ),
                const SizedBox(height: 11),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            deal.title,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context)
                                .textTheme
                                .titleMedium
                                ?.copyWith(
                                  fontWeight: FontWeight.w900,
                                  color: AppColors.ink,
                                  height: 1.25,
                                ),
                          ),
                          if (unavailableLabel != null) ...[
                            const SizedBox(height: 5),
                            _UnavailableBadge(label: unavailableLabel),
                          ],
                          const SizedBox(height: 5),
                          Row(
                            children: [
                              StoreLogoAvatar(
                                storeName: deal.storeName,
                                imageUrl: deal.storeLogoThumbnailUrl ??
                                    deal.storeLogoImageUrl,
                                size: 22,
                              ),
                              const SizedBox(width: 6),
                              Expanded(
                                child: Text(
                                  deal.storeName,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: Theme.of(context)
                                      .textTheme
                                      .bodyMedium
                                      ?.copyWith(
                                        color: AppColors.blue,
                                        fontWeight: FontWeight.w800,
                                      ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    FavoriteActionButton(
                      type: FavoriteTargetType.offer,
                      id: deal.id,
                      offer: deal,
                      compact: true,
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 10,
                  runSpacing: 6,
                  children: [
                    _Meta(icon: Icons.place_outlined, label: deal.area),
                    _Meta(icon: Icons.category_outlined, label: deal.category),
                    _Meta(
                        icon: Icons.schedule, label: deal.endsIn, isHot: true),
                  ],
                ),
                if (!isUnavailable &&
                    (distance != null ||
                        OfferNavigationAction.isAvailable(deal))) ...[
                  const SizedBox(height: 4),
                  _DealFooter(
                    dealId: deal.id,
                    distance: distance,
                    navigationAction: OfferNavigationAction.isAvailable(deal)
                        ? OfferNavigationAction(deal: deal)
                        : null,
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

String? _unavailableLabel(String? status) {
  switch (status) {
    case 'paused':
      return 'متوقف مؤقتًا';
    case 'expired':
      return 'انتهى العرض';
    case 'unavailable':
    case 'pending_review':
      return 'غير متاح حاليًا';
  }
  return null;
}

class _UnavailableBadge extends StatelessWidget {
  const _UnavailableBadge({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        decoration: BoxDecoration(
          color: AppColors.muted.withAlpha(22),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Text(
          label,
          style: const TextStyle(
            color: AppColors.muted,
            fontSize: 11,
            fontWeight: FontWeight.w800,
          ),
        ),
      );
}

class _DealImage extends StatelessWidget {
  const _DealImage({
    required this.deal,
    required this.discountLabel,
    this.imageUrl,
  });

  final MockDeal deal;
  final String discountLabel;
  final String? imageUrl;

  @override
  Widget build(BuildContext context) {
    final label = discountLabel.trim();
    final hasDiscountLabel = label.isNotEmpty;
    final statusCue = offerStatusCue(deal);

    return Stack(
      children: [
        Container(
          height: 136,
          width: double.infinity,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            gradient: const LinearGradient(
              begin: Alignment.topRight,
              end: Alignment.bottomLeft,
              colors: [
                Color(0xFF155EEF),
                Color(0xFF6EA8FF),
                Color(0xFFFFD166),
              ],
            ),
          ),
          clipBehavior: Clip.antiAlias,
          child: AffarioNetworkImage(
            imageUrl: imageUrl,
            fallback: const _DealImageFallback(),
          ),
        ),
        if (hasDiscountLabel)
          Positioned(
            top: 12,
            right: 12,
            child: Container(
              constraints: const BoxConstraints(maxWidth: 132),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
              decoration: BoxDecoration(
                color: AppColors.red,
                borderRadius: BorderRadius.circular(14),
                boxShadow: [
                  BoxShadow(
                    color: AppColors.red.withAlpha(80),
                    blurRadius: 12,
                    offset: const Offset(0, 6),
                  ),
                ],
              ),
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.w900,
                  fontSize: 13,
                ),
              ),
            ),
          ),
        if (statusCue != null)
          PositionedDirectional(
            bottom: 9,
            start: 9,
            child: _OfferStatusBadge(cue: statusCue),
          ),
      ],
    );
  }
}

class _OfferStatusBadge extends StatelessWidget {
  const _OfferStatusBadge({required this.cue});
  final OfferStatusCue cue;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        decoration: BoxDecoration(
          color:
              cue == OfferStatusCue.endingSoon ? AppColors.red : AppColors.blue,
          borderRadius: BorderRadius.circular(10),
        ),
        child: Text(
          offerStatusCueLabel(cue),
          style: const TextStyle(
            color: Colors.white,
            fontSize: 11,
            fontWeight: FontWeight.w800,
          ),
        ),
      );
}

class _DealFooter extends StatelessWidget {
  const _DealFooter({
    required this.dealId,
    this.distance,
    this.navigationAction,
  });

  final String dealId;
  final String? distance;
  final Widget? navigationAction;

  @override
  Widget build(BuildContext context) {
    final action = navigationAction;
    return Row(
      key: ValueKey('offer-card-footer-$dealId'),
      children: [
        if (distance != null)
          Expanded(
            child: _Meta(icon: Icons.near_me_outlined, label: distance!),
          ),
        if (distance != null && action != null) const SizedBox(width: 6),
        if (action != null) action,
      ],
    );
  }
}

class _DealImageFallback extends StatelessWidget {
  const _DealImageFallback();

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        Positioned(
          left: 18,
          bottom: 14,
          child: Icon(
            Icons.shopping_bag_rounded,
            size: 54,
            color: Colors.white.withAlpha(210),
          ),
        ),
        Positioned(
          right: -18,
          top: -18,
          child: Container(
            width: 108,
            height: 108,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: Colors.white.withAlpha(32),
            ),
          ),
        ),
      ],
    );
  }
}

class _Meta extends StatelessWidget {
  const _Meta({
    required this.icon,
    required this.label,
    this.isHot = false,
  });

  final IconData icon;
  final String label;
  final bool isHot;

  @override
  Widget build(BuildContext context) {
    return ConstrainedBox(
      constraints: BoxConstraints(
        maxWidth: MediaQuery.sizeOf(context).width - 72,
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 15, color: isHot ? AppColors.red : AppColors.muted),
          const SizedBox(width: 4),
          Flexible(
            child: Text(
              label.trim().isEmpty ? 'غير محدد' : label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: isHot ? AppColors.red : AppColors.muted,
                    fontWeight: FontWeight.w800,
                  ),
            ),
          ),
        ],
      ),
    );
  }
}
