import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../mock_data/mock_models.dart';
import 'affario_network_image.dart';
import 'favorite_action_button.dart';
import 'store_logo_avatar.dart';

class HomeDealCard extends StatelessWidget {
  const HomeDealCard({
    super.key,
    required this.deal,
    this.onTap,
  });

  final MockDeal deal;
  final VoidCallback? onTap;

  static const _horizontalPadding = 8.0;
  static const _imageAspectRatio = 1.5;

  static double heightForWidth(BuildContext context, double cardWidth) {
    final textScale =
        MediaQuery.textScalerOf(context).scale(1).clamp(1.0, 1.2).toDouble();
    final imageHeight =
        (cardWidth - (_horizontalPadding * 2)) / _imageAspectRatio;

    return imageHeight + 140 + (50 * (textScale - 1));
  }

  @override
  Widget build(BuildContext context) {
    final location = deal.area.trim();
    final hasLocation = location.isNotEmpty && location != 'الموقع غير محدد';

    final expiryLabel = _compactExpiryLabel(deal.endsIn);
    final isUrgentExpiry = expiryLabel == '\u0627\u0644\u064a\u0648\u0645' ||
        expiryLabel == '\u063a\u062f\u064b\u0627';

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
                  dealId: deal.id,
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
                const SizedBox(height: 6),
                _MetaRow(
                  icon: Icons.schedule,
                  label: expiryLabel,
                  color: isUrgentExpiry ? AppColors.red : AppColors.muted,
                  fontSize: 11.5,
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
    required this.dealId,
    required this.discountLabel,
    this.imageUrl,
  });

  final String dealId;
  final String discountLabel;
  final String? imageUrl;

  @override
  Widget build(BuildContext context) {
    final label = discountLabel.trim();
    final hasDiscountLabel = label.isNotEmpty;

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
          Positioned(
            top: 6,
            left: 6,
            child: FavoriteActionButton(
              type: FavoriteTargetType.offer,
              id: dealId,
              compact: true,
            ),
          ),
        ],
      ),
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
                  maxLines: 2,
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

String _compactExpiryLabel(String label) {
  final value = label.trim();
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
  return '$days \u0623\u064a\u0627\u0645';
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
