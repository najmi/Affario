import 'package:flutter/material.dart';

import '../mock_data/mock_models.dart';
import '../utils/external_action_helper.dart';
import '../utils/directions_click_reporter.dart';

class OfferNavigationAction extends StatelessWidget {
  const OfferNavigationAction({
    super.key,
    required this.deal,
    this.detailLabel = false,
    this.compact = false,
  });

  final MockDeal deal;
  final bool detailLabel;
  final bool compact;

  static bool isAvailable(MockDeal deal) {
    return deal.navigationBranchId?.isNotEmpty == true &&
        ExternalActionHelper.hasNavigationDestination(
          latitude: deal.navigationLatitude,
          longitude: deal.navigationLongitude,
        );
  }

  @override
  Widget build(BuildContext context) {
    return TextButton.icon(
      key: ValueKey('offer-directions-${deal.id}'),
      onPressed: () => ExternalActionHelper.openNavigation(
        context,
        latitude: deal.navigationLatitude,
        longitude: deal.navigationLongitude,
        onValidTap: () => DirectionsClickReporter.recordOffer(deal.id),
      ),
      icon: const Icon(Icons.navigation_outlined, size: 16),
      label: Text(
        detailLabel ? 'الاتجاه إلى المتجر' : 'الاتجاه',
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        softWrap: false,
      ),
      style: TextButton.styleFrom(
        foregroundColor: compact ? Colors.white : null,
        backgroundColor: compact ? const Color(0xD90F766E) : null,
        minimumSize: compact ? const Size(0, 28) : const Size(0, 36),
        padding: compact
            ? const EdgeInsets.symmetric(horizontal: 7, vertical: 4)
            : const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
        tapTargetSize: MaterialTapTargetSize.padded,
      ),
    );
  }
}
