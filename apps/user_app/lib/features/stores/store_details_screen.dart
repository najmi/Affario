import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../../core/api/api_client.dart';
import '../../core/api/public_api_models.dart';
import '../../core/api/public_api_service.dart';
import '../../core/api/public_browsing_adapters.dart';
import '../../core/location/store_branch_resolver.dart';
import '../../core/location/user_location_service.dart';
import '../../core/mock_data/mock_models.dart';
import '../../core/state/near_me_state.dart';
import '../../core/state/recently_viewed_repository.dart';
import '../../core/state/selected_city_state.dart';
import '../../core/utils/detail_open_reporter.dart';
import '../../core/utils/distance_formatter.dart';
import '../../core/widgets/store_logo_avatar.dart';
import '../../core/utils/external_action_helper.dart';
import '../../core/utils/directions_click_reporter.dart';
import '../../core/widgets/app_section_header.dart';
import '../../core/widgets/deal_card.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/follow_store_button.dart';
import '../../core/widgets/responsive_details_action_grid.dart';
import '../../core/widgets/share_options_sheet.dart';
import '../deals/deal_details_sheet.dart';
import '../../core/utils/arabic_count.dart';
import '../../core/utils/contact_click_reporter.dart';
import '../../core/utils/share_content.dart';

class StoreDetailsScreen extends StatefulWidget {
  const StoreDetailsScreen({
    super.key,
    required this.store,
    this.offerBranchId,
  });

  final MockStore store;
  final String? offerBranchId;

  @override
  State<StoreDetailsScreen> createState() => _StoreDetailsScreenState();
}

class _StoreDetailsScreenState extends State<StoreDetailsScreen> {
  final _api = PublicApiService();

  bool _loading = true;
  String? _error;
  late MockStore _store = widget.store;
  List<MockDeal> _storeDeals = const [];
  List<Branch> _branches = const [];
  final _openReporter = DetailOpenReporter();
  final _locationState = SelectedCityState.instance;
  final _nearMeState = NearMeState.instance;

  @override
  void initState() {
    super.initState();
    _locationState.addListener(_refreshBranchResolution);
    _nearMeState.addListener(_refreshBranchResolution);
    _loadStore();
  }

  @override
  void dispose() {
    _locationState.removeListener(_refreshBranchResolution);
    _nearMeState.removeListener(_refreshBranchResolution);
    _api.close();
    super.dispose();
  }

  void _refreshBranchResolution() {
    if (mounted) setState(() {});
  }

  Future<void> _loadStore() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final response = await _api.fetchStoreDetail(widget.store.id);
      final detail = response.data;
      if (!mounted) return;
      setState(() {
        _store = storeToMock(detail);
        _storeDeals = detail.offers.map(offerToMock).toList(growable: false);
        _branches = detail.branches;
        _loading = false;
      });
      _recordOpen();
      unawaited(RecentlyViewedRepository.instance.recordStore(_store));
    } on ApiException {
      if (!mounted) return;
      setState(() {
        _error =
            '\u062a\u0639\u0630\u0631 \u062a\u062d\u0645\u064a\u0644 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0645\u062a\u062c\u0631';
        _loading = false;
      });
    }
  }

  void _recordOpen() {
    _openReporter.record(() => _api.recordStoreDetailsOpen(widget.store.id));
  }

  @override
  Widget build(BuildContext context) {
    if (_loading && _storeDeals.isEmpty) {
      return Scaffold(
        appBar: AppBar(title: Text(widget.store.name)),
        body: const Center(
            child: Text(
                '\u062c\u0627\u0631\u064a \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0645\u062a\u062c\u0631...')),
      );
    }

    if (_error != null && _storeDeals.isEmpty) {
      return Scaffold(
        appBar: AppBar(title: Text(widget.store.name)),
        body: Padding(
          padding: const EdgeInsets.all(18),
          child: Center(
            child: EmptyState(
              title: _error!,
              message:
                  '\u062a\u062d\u0642\u0642 \u0645\u0646 \u0627\u062a\u0635\u0627\u0644\u0643 \u062b\u0645 \u0623\u0639\u062f \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629.',
              icon: Icons.wifi_off_outlined,
              actionLabel:
                  '\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629',
              onAction: _loadStore,
              secondaryActionLabel: '\u0631\u062c\u0648\u0639',
              onSecondaryAction: () => Navigator.of(context).maybePop(),
            ),
          ),
        ),
      );
    }

    final nearbyPosition = _nearMeState.isActive
        ? UserLocationPosition(
            latitude: _nearMeState.latitude!,
            longitude: _nearMeState.longitude!,
          )
        : null;
    final branchResolution = resolveStoreBranches(
      branches: _branches,
      offerBranchId: widget.offerBranchId,
      selectedAreaId: _locationState.areaId,
      nearbyPosition: nearbyPosition,
    );
    final primaryBranch = branchResolution.primaryDestination;
    final hasStoreFallbackDestination = _branches.isEmpty &&
        ExternalActionHelper.hasNavigationDestination(
          latitude: _store.latitude,
          longitude: _store.longitude,
        );

    return Scaffold(
      appBar: AppBar(
        title: Text(
          _store.name,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
        actions: [
          IconButton(
            onPressed: () => showShareStoreSheet(context, _store),
            icon: const Icon(Icons.share_outlined),
            tooltip:
                '\u0645\u0634\u0627\u0631\u0643\u0629 \u0627\u0644\u0645\u062a\u062c\u0631',
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 24),
        children: [
          Stack(
            clipBehavior: Clip.none,
            alignment: Alignment.bottomCenter,
            children: [
              Container(
                height: 190,
                margin: const EdgeInsets.symmetric(horizontal: 18),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(24),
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
                child: _store.coverImageUrl == null
                    ? const Center(
                        child: Icon(
                          Icons.storefront_rounded,
                          color: Colors.white,
                          size: 58,
                        ),
                      )
                    : Image.network(
                        _store.coverImageUrl!,
                        fit: BoxFit.cover,
                        errorBuilder: (_, __, ___) => const Center(
                          child: Icon(
                            Icons.storefront_rounded,
                            color: Colors.white,
                            size: 58,
                          ),
                        ),
                      ),
              ),
              Positioned(
                bottom: -44,
                child: CircleAvatar(
                  radius: 50,
                  backgroundColor: Colors.white,
                  child: StoreLogoAvatar(
                    storeName: _store.name,
                    imageUrl: _store.logoImageUrl,
                    size: 84,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 58),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 18),
            child: Column(
              children: [
                Text(
                  _store.name,
                  textAlign: TextAlign.center,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                        color: AppColors.ink,
                        fontWeight: FontWeight.w900,
                      ),
                ),
                const SizedBox(height: 10),
                Text(
                  '${_store.category} \u2022 ${_store.area} \u2022 ${arabicCount(_store.branches, branchCountForms)}',
                  textAlign: TextAlign.center,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: AppColors.muted,
                        fontWeight: FontWeight.w700,
                      ),
                ),
                const SizedBox(height: 18),
                SizedBox(
                  width: double.infinity,
                  child: FollowStoreButton(store: _store),
                ),
                const SizedBox(height: 10),
                if (primaryBranch != null || hasStoreFallbackDestination) ...[
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton.icon(
                      onPressed: () {
                        final branch = primaryBranch?.branch;
                        ExternalActionHelper.openNavigation(
                          context,
                          latitude: branch?.latitude ?? _store.latitude,
                          longitude: branch?.longitude ?? _store.longitude,
                          onValidTap: () =>
                              DirectionsClickReporter.recordStore(_store.id),
                        );
                      },
                      icon: const Icon(Icons.directions_outlined),
                      label: const Text('الاتجاه'),
                    ),
                  ),
                  const SizedBox(height: 10),
                ],
                ResponsiveDetailsActionGrid(
                  children: [
                    if (ExternalActionHelper.hasWhatsAppDestination(
                      _store.whatsapp,
                    ))
                      _StoreActionButton(
                        icon: Icons.chat_outlined,
                        label: '\u0648\u0627\u062a\u0633\u0627\u0628',
                        onPressed: () {
                          ContactClickReporter.recordStore(
                            _store.id,
                            ContactClickReporter.whatsapp,
                          );
                          ExternalActionHelper.openWhatsApp(
                            context,
                            whatsapp: _store.whatsapp,
                            message: storeWhatsAppMessage(_store),
                          );
                        },
                      ),
                    _StoreActionButton(
                      icon: Icons.share_outlined,
                      label: '\u0645\u0634\u0627\u0631\u0643\u0629',
                      onPressed: () => showShareStoreSheet(context, _store),
                    ),
                  ],
                ),
                if (branchResolution.branches.isNotEmpty) ...[
                  const SizedBox(height: 18),
                  const AppSectionHeader(title: 'الفروع والمواقع'),
                  const SizedBox(height: 8),
                  ...branchResolution.branches.map(
                    (resolved) => Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: _BranchLocationRow(
                        resolved: resolved,
                        storeId: _store.id,
                      ),
                    ),
                  ),
                ],
                const SizedBox(height: 14),
                TextButton(
                  onPressed: () {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text(
                          '\u0633\u064a\u062a\u0645 \u062a\u0641\u0639\u064a\u0644 \u0637\u0644\u0628 \u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0645\u062a\u062c\u0631 \u0644\u0627\u062d\u0642\u0627\u064b',
                        ),
                      ),
                    );
                  },
                  child: const Text(
                    '\u0647\u0644 \u0623\u0646\u062a \u0635\u0627\u062d\u0628 \u0647\u0630\u0627 \u0627\u0644\u0645\u062a\u062c\u0631\u061f \u0627\u0637\u0644\u0628 \u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0645\u062a\u062c\u0631',
                  ),
                ),
                const SizedBox(height: 16),
                const AppSectionHeader(
                    title:
                        '\u0639\u0631\u0648\u0636 \u0627\u0644\u0645\u062a\u062c\u0631'),
                const SizedBox(height: 10),
                if (_storeDeals.isEmpty)
                  const EmptyState(
                    title:
                        '\u0644\u0627 \u062a\u0648\u062c\u062f \u0639\u0631\u0648\u0636 \u062d\u0627\u0644\u064a\u0627\u064b',
                    message:
                        '\u0633\u0646\u0638\u0647\u0631 \u0639\u0631\u0648\u0636 \u0647\u0630\u0627 \u0627\u0644\u0645\u062a\u062c\u0631 \u0647\u0646\u0627 \u0639\u0646\u062f \u062a\u0648\u0641\u0631\u0647\u0627.',
                    icon: Icons.local_offer_outlined,
                  )
                else
                  ..._storeDeals.map(
                    (deal) => Padding(
                      padding: const EdgeInsets.only(bottom: 14),
                      child: DealCard(
                        deal: deal,
                        onTap: () => showPublicDealDetailsSheet(
                          context,
                          deal.id,
                          initialDeal: deal,
                        ),
                      ),
                    ),
                  ),
                if (_branches.isEmpty && !hasStoreFallbackDestination) ...[
                  const SizedBox(height: 14),
                  const EmptyState(
                    title:
                        '\u0645\u0648\u0642 \u0627\u0644\u0645\u062a\u062c\u0631 \u063a\u064a\u0631 \u0645\u062a\u0648\u0641\u0631 \u062d\u0627\u0644\u064a\u0627\u064b',
                    message:
                        '\u0644\u0627 \u062a\u062a\u0648\u0641\u0631 \u0628\u064a\u0627\u0646\u0627\u062a \u0645\u0648\u0642\u0639 \u064a\u0645\u0643\u0646 \u0641\u062a\u062d\u0647\u0627 \u0639\u0644\u0649 \u0627\u0644\u062e\u0631\u064a\u0637\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u0645\u062a\u062c\u0631 \u062d\u0627\u0644\u064a\u0627\u064b.',
                    icon: Icons.location_off_outlined,
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _StoreActionButton extends StatelessWidget {
  const _StoreActionButton({
    required this.icon,
    required this.label,
    required this.onPressed,
  });

  final IconData icon;
  final String label;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: double.infinity,
      child: OutlinedButton.icon(
        onPressed: onPressed,
        icon: Icon(icon, size: 18),
        label: Text(
          label,
          maxLines: 1,
          overflow: TextOverflow.clip,
          softWrap: false,
        ),
      ),
    );
  }
}

class _BranchLocationRow extends StatelessWidget {
  const _BranchLocationRow({required this.resolved, required this.storeId});

  final ResolvedStoreBranch resolved;
  final String storeId;

  @override
  Widget build(BuildContext context) {
    final branch = resolved.branch;
    final distance = formatDistanceKm(resolved.distanceKm, compact: true);
    final address = branch.address?.trim();
    final label = switch (resolved.preference) {
      StoreBranchPreference.offer => 'فرع العرض',
      StoreBranchPreference.nearby => 'الأقرب إليك',
      StoreBranchPreference.area => 'الأنسب لمنطقتك',
      StoreBranchPreference.fallback => null,
    };
    final detail = [
      if (label != null) label,
      if (distance != null) distance,
      if (address != null && address.isNotEmpty) address,
    ].join(' • ');

    return Container(
      padding: const EdgeInsetsDirectional.fromSTEB(12, 10, 10, 10),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.line),
      ),
      child: Row(
        children: [
          const Icon(Icons.location_on_outlined, color: AppColors.muted),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  branch.name.isEmpty ? 'فرع المتجر' : branch.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        color: AppColors.ink,
                        fontWeight: FontWeight.w800,
                      ),
                ),
                if (detail.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    detail,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: AppColors.muted,
                        ),
                  ),
                ],
              ],
            ),
          ),
          if (resolved.hasNavigationDestination)
            TextButton.icon(
              onPressed: () => ExternalActionHelper.openNavigation(
                context,
                latitude: branch.latitude,
                longitude: branch.longitude,
                onValidTap: () => DirectionsClickReporter.recordStore(storeId),
              ),
              icon: const Icon(Icons.directions_outlined, size: 18),
              label: const Text('الاتجاه'),
            ),
        ],
      ),
    );
  }
}
