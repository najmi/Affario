import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../../core/api/api_client.dart';
import '../../core/api/public_api_service.dart';
import '../../core/api/public_browsing_adapters.dart';
import '../../core/mock_data/mock_models.dart';
import '../../core/utils/external_action_helper.dart';
import '../../core/widgets/app_section_header.dart';
import '../../core/widgets/deal_card.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/favorite_action_button.dart';
import '../../core/widgets/share_options_sheet.dart';
import '../deals/deal_details_sheet.dart';

class StoreDetailsScreen extends StatefulWidget {
  const StoreDetailsScreen({
    super.key,
    required this.store,
  });

  final MockStore store;

  @override
  State<StoreDetailsScreen> createState() => _StoreDetailsScreenState();
}

class _StoreDetailsScreenState extends State<StoreDetailsScreen> {
  final _api = PublicApiService();

  bool _loading = true;
  String? _error;
  late MockStore _store = widget.store;
  List<MockDeal> _storeDeals = const [];

  @override
  void initState() {
    super.initState();
    _loadStore();
  }

  @override
  void dispose() {
    _api.close();
    super.dispose();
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
        _loading = false;
      });
    } on ApiException {
      if (!mounted) return;
      setState(() {
        _error =
            '\u062a\u0639\u0630\u0631 \u062a\u062d\u0645\u064a\u0644 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0645\u062a\u062c\u0631';
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading && _storeDeals.isEmpty) {
      return Scaffold(
        appBar: AppBar(title: Text(widget.store.name)),
        body: const Center(
            child: Text(
                '\u062c\u0627\u0631\u064a \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0639\u0631\u0648\u0636...')),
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
                  child: CircleAvatar(
                    radius: 42,
                    backgroundColor: AppColors.blue,
                    backgroundImage: _store.logoImageUrl == null
                        ? null
                        : NetworkImage(_store.logoImageUrl!),
                    child: _store.logoImageUrl == null
                        ? Text(
                            _store.name.isEmpty
                                ? '?'
                                : _store.name.substring(0, 1),
                            style: const TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w900,
                              fontSize: 28,
                            ),
                          )
                        : null,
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
                  '${_store.category} \u2022 ${_store.area} \u2022 ${_store.branches} \u0641\u0631\u0648\u0639',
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
                  child: FavoriteActionButton(
                    type: FavoriteTargetType.store,
                    id: _store.id,
                    filled: true,
                  ),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  alignment: WrapAlignment.center,
                  children: [
                    _StoreActionButton(
                      icon: Icons.chat_outlined,
                      label: '\u0648\u0627\u062a\u0633\u0627\u0628',
                      onPressed: () => ExternalActionHelper.openWhatsApp(
                        context,
                        whatsapp: _store.whatsapp,
                        fallbackPhone: _store.phone,
                        message:
                            'مرحباً، أريد الاستفسار عن عروض ${_store.name} على Affario',
                      ),
                    ),
                    _StoreActionButton(
                      icon: Icons.call_outlined,
                      label: '\u0627\u062a\u0635\u0627\u0644',
                      onPressed: () => ExternalActionHelper.openPhone(
                        context,
                        phone: _store.phone,
                      ),
                    ),
                    _StoreActionButton(
                      icon: Icons.place_outlined,
                      label: '\u0627\u0644\u0645\u0648\u0642\u0639',
                      onPressed: () => ExternalActionHelper.openMap(
                        context,
                        latitude: _store.latitude,
                        longitude: _store.longitude,
                        address: _store.address ?? _store.area,
                      ),
                    ),
                    _StoreActionButton(
                      icon: Icons.share_outlined,
                      label: '\u0645\u0634\u0627\u0631\u0643\u0629',
                      onPressed: () => showShareStoreSheet(context, _store),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                OutlinedButton.icon(
                  onPressed: () => ExternalActionHelper.openMap(
                    context,
                    latitude: _store.latitude,
                    longitude: _store.longitude,
                    address: _store.address ?? _store.area,
                  ),
                  icon: const Icon(Icons.map_outlined),
                  label: const Text(
                      '\u0627\u0644\u0641\u0631\u0648\u0639 \u0648\u0627\u0644\u0645\u0648\u0642\u0639'),
                ),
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
                const SizedBox(height: 14),
                const EmptyState(
                  title:
                      '\u0645\u0648\u0642\u0639 \u0627\u0644\u0645\u062a\u062c\u0631 \u063a\u064a\u0631 \u0645\u0643\u062a\u0645\u0644 \u062d\u0627\u0644\u064a\u0627\u064b',
                  message:
                      '\u0633\u0646\u062d\u062f\u062b \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0645\u0648\u0642\u0639 \u0648\u0627\u0644\u0641\u0631\u0648\u0639 \u0642\u0631\u064a\u0628\u0627\u064b',
                  icon: Icons.location_off_outlined,
                ),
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
      width: 118,
      child: OutlinedButton.icon(
        onPressed: onPressed,
        icon: Icon(icon, size: 18),
        label: Text(label),
      ),
    );
  }
}
