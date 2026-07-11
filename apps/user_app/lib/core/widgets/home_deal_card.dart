import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../mock_data/mock_models.dart';
import 'affario_network_image.dart';
import 'favorite_action_button.dart';

class HomeDealCard extends StatelessWidget {
  const HomeDealCard({
    super.key,
    required this.deal,
    this.onTap,
  });

  final MockDeal deal;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final discountLabel = deal.discountLabel.trim();
    final hasDiscountLabel = discountLabel.isNotEmpty;

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.line),
        boxShadow: [
          BoxShadow(
            color: AppColors.blue.withAlpha(14),
            blurRadius: 13,
            offset: const Offset(0, 6),
          ),
        ],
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
                  discountLabel: discountLabel,
                  imageUrl: deal.imageUrl,
                ),
                const SizedBox(height: 7),
                Text(
                  deal.title,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        color: AppColors.ink,
                        fontWeight: FontWeight.w900,
                        height: 1.15,
                      ),
                ),
                const SizedBox(height: 3),
                Text(
                  deal.storeName,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: AppColors.blue,
                        fontWeight: FontWeight.w800,
                        height: 1.1,
                      ),
                ),
                const SizedBox(height: 5),
                if (hasDiscountLabel)
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                    decoration: BoxDecoration(
                      color: AppColors.red.withAlpha(12),
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      'خصم $discountLabel',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                            color: AppColors.red,
                            fontWeight: FontWeight.w900,
                            height: 1,
                          ),
                    ),
                  )
                else
                  const SizedBox(height: 16),
                const Spacer(),
                _MetaRow(
                  icon: Icons.schedule,
                  label: deal.endsIn,
                  color: AppColors.red,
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

    return Stack(
      children: [
        Container(
          height: 84,
          width: double.infinity,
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
                  fontSize: 11,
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
    );
  }
}

class _MetaRow extends StatelessWidget {
  const _MetaRow({
    required this.icon,
    required this.label,
    required this.color,
  });

  final IconData icon;
  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(icon, size: 13, color: color),
        const SizedBox(width: 4),
        Expanded(
          child: Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  color: color,
                  fontWeight: FontWeight.w800,
                  height: 1,
                ),
          ),
        ),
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
