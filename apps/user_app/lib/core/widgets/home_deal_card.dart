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
import '../api/public_browsing_adapters.dart'
    show arabicMonthNames, offerExpiryDatePrefix;

class HomeDealCard extends StatelessWidget {
  const HomeDealCard({
    super.key,
    required this.deal,
    this.onTap,
    this.showDistance = false,
  });

  final MockDeal deal;
  final VoidCallback? onTap;
  final bool showDistance;

  static const _horizontalPadding = 8.0;
  static const _imageAspectRatio = 1.5;

  static double heightForWidth(
    BuildContext context,
    double cardWidth, {
    required bool hasFooterActions,
  }) {
    final textScale =
        MediaQuery.textScalerOf(context).scale(1).clamp(1.0, 1.2).toDouble();
    final imageHeight =
        (cardWidth - (_horizontalPadding * 2)) / _imageAspectRatio;

    // The horizontal Home list needs a finite height. Derive the content
    // allowance from the bounded card rows instead of assuming the optional
    // Nearby/directions row will always fit into the expiry-only layout.
    final contentHeight = hasFooterActions ? 176.0 : 148.0;
    return imageHeight + contentHeight + (60 * (textScale - 1));
  }

  @override
  Widget build(BuildContext context) {
    if (deal.status != null && deal.status != 'active')
      return _buildCard(context);
    return OfferImpression(offerId: deal.id, child: _buildCard(context));
  }

  Widget _buildCard(BuildContext context) {
    final location = deal.area.trim();
    final hasLocation = location.isNotEmpty && location != 'الموقع غير محدد';

    final expiryLabel = compactExpiryLabel(deal.endsIn);
    final isUrgentExpiry = expiryLabel == '\u0627\u0644\u064a\u0648\u0645' ||
        expiryLabel == '\u063a\u062f\u064b\u0627';
    final distance =
        showDistance ? formatDistanceKm(deal.distanceKm, compact: true) : null;
    final hasNavigation = OfferNavigationAction.isAvailable(deal);

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.line),
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _HomeDealImage(
                  deal: deal,
                  discountLabel: deal.discountLabel,
                  imageUrl: deal.imageUrl,
                ),
                const SizedBox(height: 7),
                Text(
                  deal.title,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        color: AppColors.ink,
                        fontSize: 14,
                        fontWeight: FontWeight.w900,
                        height: 1.18,
                      ),
                ),
                const SizedBox(height: 5),
                _StoreLocationLine(
                  storeName: deal.storeName,
                  storeLogoImageUrl: deal.storeLogoImageUrl,
                  location: hasLocation ? location : null,
                ),
                const SizedBox(height: 4),
                _HomeDealFooter(
                  dealId: deal.id,
                  expiryLabel: expiryLabel,
                  isUrgentExpiry: isUrgentExpiry,
                  distance: distance,
                  navigationAction:
                      hasNavigation ? OfferNavigationAction(deal: deal) : null,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _HomeDealImage extends StatelessWidget {
  const _HomeDealImage({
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

    return AspectRatio(
      aspectRatio: HomeDealCard._imageAspectRatio,
      child: Stack(
        fit: StackFit.expand,
        children: [
          Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(15),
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
              top: 7,
              right: 7,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: AppColors.red,
                  borderRadius: BorderRadius.circular(11),
                ),
                child: Text(
                  label,
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w900,
                    fontSize: 12,
                  ),
                ),
              ),
            ),
          if (statusCue != null)
            PositionedDirectional(
              bottom: 7,
              start: 7,
              child: _HomeOfferStatusBadge(cue: statusCue),
            ),
          Positioned(
            top: 6,
            left: 6,
            child: FavoriteActionButton(
              type: FavoriteTargetType.offer,
              id: deal.id,
              offer: deal,
              compact: true,
            ),
          ),
        ],
      ),
    );
  }
}

class _HomeOfferStatusBadge extends StatelessWidget {
  const _HomeOfferStatusBadge({required this.cue});
  final OfferStatusCue cue;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
        decoration: BoxDecoration(
          color:
              cue == OfferStatusCue.endingSoon ? AppColors.red : AppColors.blue,
          borderRadius: BorderRadius.circular(9),
        ),
        child: Text(
          offerStatusCueLabel(cue),
          style: const TextStyle(
              color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800),
        ),
      );
}

class _HomeDealFooter extends StatelessWidget {
  const _HomeDealFooter({
    required this.dealId,
    required this.expiryLabel,
    required this.isUrgentExpiry,
    this.distance,
    this.navigationAction,
  });

  final String dealId;
  final String expiryLabel;
  final bool isUrgentExpiry;
  final String? distance;
  final Widget? navigationAction;

  @override
  Widget build(BuildContext context) {
    final action = navigationAction;
    final hasActionRow = distance != null || action != null;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _MetaRow(
          icon: Icons.schedule,
          label: expiryLabel,
          color: isUrgentExpiry ? AppColors.red : AppColors.muted,
          fontSize: 11.5,
        ),
        if (hasActionRow) ...[
          const SizedBox(height: 1),
          Row(
            key: ValueKey('home-offer-footer-$dealId'),
            children: [
              if (distance != null)
                Expanded(
                  child: _FooterDistance(label: distance!),
                ),
              if (distance != null && action != null) const SizedBox(width: 4),
              if (action != null) action,
            ],
          ),
        ],
      ],
    );
  }
}

class _StoreLocationLine extends StatelessWidget {
  const _StoreLocationLine({
    required this.storeName,
    this.storeLogoImageUrl,
    this.location,
  });

  final String storeName;
  final String? storeLogoImageUrl;
  final String? location;

  @override
  Widget build(BuildContext context) {
    final locationText = location?.trim();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            StoreLogoAvatar(
              storeName: storeName,
              imageUrl: storeLogoImageUrl,
              size: 18,
            ),
            const SizedBox(width: 5),
            Expanded(
              child: Text(
                storeName,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: AppColors.muted,
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      height: 1.15,
                    ),
              ),
            ),
          ],
        ),
        if (locationText != null && locationText.isNotEmpty) ...[
          const SizedBox(height: 3),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(
                Icons.place_outlined,
                size: 13,
                color: AppColors.muted,
              ),
              const SizedBox(width: 2),
              Expanded(
                child: Text(
                  locationText,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  softWrap: true,
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: AppColors.muted,
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        height: 1.1,
                      ),
                ),
              ),
            ],
          ),
        ],
      ],
    );
  }
}

class _FooterDistance extends StatelessWidget {
  const _FooterDistance({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Row(
        children: [
          const Icon(Icons.near_me_outlined, size: 14, color: AppColors.muted),
          const SizedBox(width: 4),
          Expanded(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: AppColors.muted,
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    height: 1.1,
                  ),
            ),
          ),
        ],
      ),
    );
  }
}

class _MetaRow extends StatelessWidget {
  const _MetaRow({
    required this.icon,
    required this.label,
    required this.color,
    required this.fontSize,
  });

  final IconData icon;
  final String label;
  final Color color;
  final double fontSize;

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.centerLeft,
      child: Directionality(
        textDirection: TextDirection.rtl,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 14, color: color),
            const SizedBox(width: 4),
            Text(
              label,
              textDirection: TextDirection.rtl,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: color,
                    fontSize: fontSize,
                    fontWeight: FontWeight.w800,
                    height: 1.1,
                  ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Short expiry text for the small chip on Home offer cards.
String compactExpiryLabel(String label, {DateTime? now}) {
  final value = label.trim();
  if (value.startsWith(offerExpiryDatePrefix)) {
    // "ينتهي في 31 يناير 2027" -> "31 يناير", keeping the year only when it
    // is not the current one.
    final parts = value.substring(offerExpiryDatePrefix.length).split(' ');
    if (parts.length == 3 && arabicMonthNames.contains(parts[1])) {
      final year = int.tryParse(parts[2]);
      final currentYear = (now ?? DateTime.now()).year;
      return year == null || year == currentYear
          ? '${parts[0]} ${parts[1]}'
          : '${parts[0]} ${parts[1]} ${parts[2]}';
    }
    return value.substring(offerExpiryDatePrefix.length);
  }
  if (value.contains('\u0627\u0644\u064a\u0648\u0645'))
    return '\u0627\u0644\u064a\u0648\u0645';
  if (value.contains('\u063a\u062f\u0627\u064b'))
    return '\u063a\u062f\u064b\u0627';
  if (value.contains('\u064a\u0648\u0645\u064a\u0646'))
    return '\u064a\u0648\u0645\u0627\u0646';

  final days =
      int.tryParse(RegExp(r'[0-9]+').firstMatch(value)?.group(0) ?? '');
  if (days == null) return value;
  if (days <= 0) return '\u0627\u0644\u064a\u0648\u0645';
  if (days == 1) return '\u063a\u062f\u064b\u0627';
  if (days == 2) return '\u064a\u0648\u0645\u0627\u0646';
  if (days <= 10) return '$days أيام';
  return '$days يوماً';
}

class _DealImageFallback extends StatelessWidget {
  const _DealImageFallback();

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        Positioned(
          left: 11,
          bottom: 10,
          child: Icon(
            Icons.shopping_bag_rounded,
            size: 34,
            color: Colors.white.withAlpha(215),
          ),
        ),
        Positioned(
          right: -14,
          top: -14,
          child: Container(
            width: 70,
            height: 70,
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
