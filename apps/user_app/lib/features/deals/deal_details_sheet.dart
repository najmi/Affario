import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../../core/api/api_client.dart';
import '../../core/api/public_api_service.dart';
import '../../core/api/public_browsing_adapters.dart';
import '../../core/api/public_api_models.dart' show PublicStore;
import '../../core/mock_data/mock_models.dart';
import '../../core/widgets/affario_network_image.dart';
import '../../core/widgets/favorite_action_button.dart';
import '../../core/widgets/responsive_details_action_grid.dart';
import '../../core/widgets/store_logo_avatar.dart';
import '../../core/widgets/share_options_sheet.dart';
import '../../core/utils/external_action_helper.dart';
import '../stores/store_details_screen.dart';

void showDealDetailsSheet(BuildContext context, MockDeal deal) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    isDismissible: true,
    enableDrag: true,
    backgroundColor: Colors.transparent,
    builder: (context) => DealDetailsSheet(deal: deal),
  );
}

void showPublicDealDetailsSheet(
  BuildContext context,
  String offerId, {
  MockDeal? initialDeal,
}) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    isDismissible: true,
    enableDrag: true,
    backgroundColor: Colors.transparent,
    builder: (context) => _PublicDealDetailsLoader(
      offerId: offerId,
      initialDeal: initialDeal,
    ),
  );
}

class _PublicDealDetailsLoader extends StatefulWidget {
  const _PublicDealDetailsLoader({
    required this.offerId,
    this.initialDeal,
  });

  final String offerId;
  final MockDeal? initialDeal;

  @override
  State<_PublicDealDetailsLoader> createState() =>
      _PublicDealDetailsLoaderState();
}

class _PublicDealDetailsLoaderState extends State<_PublicDealDetailsLoader> {
  final _api = PublicApiService();
  late Future<MockDeal> _future;

  @override
  void initState() {
    super.initState();
    _future = _load();
  }

  @override
  void dispose() {
    _api.close();
    super.dispose();
  }

  Future<MockDeal> _load() async {
    final response = await _api.fetchOfferDetail(widget.offerId);
    final deal = offerToMock(response.data);
    final storeId = response.data.store?.id;
    if (storeId == null || storeId.isEmpty) return deal;

    try {
      final storeResponse = await _api.fetchStoreDetail(storeId);
      return _dealWithStoreContact(deal, storeResponse.data);
    } on ApiException {
      return deal;
    }
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<MockDeal>(
      future: _future,
      initialData: widget.initialDeal,
      builder: (context, snapshot) {
        if (snapshot.hasData) {
          return DealDetailsSheet(deal: snapshot.data!);
        }
        if (snapshot.hasError) {
          final unavailable = snapshot.error is ApiException;
          return _DealDetailStateSheet(
            message: unavailable
                ? 'هذا العرض لم يعد متاحاً'
                : 'تعذر تحميل البيانات، حاول لاحقاً',
          );
        }
        return const _DealDetailStateSheet(message: 'جاري تحميل العروض...');
      },
    );
  }
}

class DealDetailsSheet extends StatefulWidget {
  const DealDetailsSheet({
    super.key,
    required this.deal,
  });

  final MockDeal deal;

  @override
  State<DealDetailsSheet> createState() => _DealDetailsSheetState();
}

class _DealDetailsSheetState extends State<DealDetailsSheet> {
  Future<void> _openStore() async {
    final storeId = widget.deal.storeId;
    if (storeId == null || storeId.isEmpty) return;
    final api = PublicApiService();
    try {
      final response = await api.fetchStoreDetail(storeId);
      if (!mounted) return;
      await Navigator.of(context).push(
        MaterialPageRoute(
          builder: (_) => StoreDetailsScreen(store: storeToMock(response.data)),
        ),
      );
    } finally {
      api.close();
    }
  }

  @override
  Widget build(BuildContext context) {
    final deal = widget.deal;

    return SafeArea(
      top: false,
      child: DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.76,
        minChildSize: 0.50,
        maxChildSize: 0.94,
        builder: (context, scrollController) {
          return Container(
            decoration: const BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(top: Radius.circular(30)),
            ),
            child: ListView(
              controller: scrollController,
              padding: const EdgeInsets.fromLTRB(18, 9, 18, 88),
              children: [
                const _SheetHandle(),
                const SizedBox(height: 10),
                _HeroImage(
                  dealId: deal.id,
                  discountLabel: deal.discountLabel,
                  imageUrl: deal.imageUrl,
                  onShare: () => showShareDealSheet(context, deal),
                ),
                const SizedBox(height: 12),
                Text(
                  deal.title,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        color: AppColors.ink,
                        fontWeight: FontWeight.w900,
                        height: 1.18,
                      ),
                ),
                const SizedBox(height: 4),
                InkWell(
                  onTap: deal.storeId == null ? null : _openStore,
                  borderRadius: BorderRadius.circular(10),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        StoreLogoAvatar(
                          storeName: deal.storeName,
                          imageUrl: deal.storeLogoImageUrl,
                          size: 28,
                        ),
                        const SizedBox(width: 7),
                        Flexible(
                          child: Text(
                            deal.storeName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context)
                                .textTheme
                                .titleMedium
                                ?.copyWith(
                                  color: AppColors.blue,
                                  fontWeight: FontWeight.w900,
                                ),
                          ),
                        ),
                        const SizedBox(width: 4),
                        const Icon(Icons.chevron_left, color: AppColors.blue),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    _InfoChip(
                        icon: Icons.schedule, label: deal.endsIn, hot: true),
                    _InfoChip(icon: Icons.place_outlined, label: deal.area),
                    _InfoChip(
                        icon: Icons.category_outlined, label: deal.category),
                  ],
                ),
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppColors.blue.withAlpha(12),
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: AppColors.blue.withAlpha(26)),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 32,
                        height: 32,
                        decoration: BoxDecoration(
                          color: AppColors.green.withAlpha(18),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(
                          Icons.verified_outlined,
                          color: AppColors.green,
                          size: 19,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          deal.availabilityNote,
                          style:
                              Theme.of(context).textTheme.bodyMedium?.copyWith(
                                    color: AppColors.ink,
                                    height: 1.38,
                                    fontWeight: FontWeight.w600,
                                  ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                FilledButton.icon(
                  onPressed: () => _showMockAction(
                    context,
                    '\u0633\u064a\u062a\u0645 \u062a\u0641\u0639\u064a\u0644 \u0647\u0630\u0647 \u0627\u0644\u0645\u064a\u0632\u0629 \u0644\u0627\u062d\u0642\u0627\u064b',
                  ),
                  icon: const Icon(Icons.playlist_add_check_rounded),
                  label: const Text(
                      '\u0623\u0636\u0641 \u0644\u0642\u0627\u0626\u0645\u062a\u064a'),
                ),
                const SizedBox(height: 6),
                Text(
                  'التذكير قبل انتهاء العرض سيتوفر لاحقاً',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: AppColors.muted,
                        fontWeight: FontWeight.w700,
                      ),
                ),
                const SizedBox(height: 10),
                ResponsiveDetailsActionGrid(
                  children: [
                    _ActionButton(
                      icon: Icons.chat_outlined,
                      label: '\u0648\u0627\u062a\u0633\u0627\u0628',
                      onPressed: () => ExternalActionHelper.openWhatsApp(
                        context,
                        whatsapp: deal.storeWhatsApp,
                        fallbackPhone: deal.storePhone,
                        message:
                            '\u0645\u0631\u062d\u0628\u0627\u064b\u060c \u0623\u0631\u064a\u062f \u0627\u0644\u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0639\u0646 \u0639\u0631\u0636 ${deal.title} \u0645\u0646 ${deal.storeName} \u0639\u0644\u0649 Affario',
                      ),
                    ),
                    _ActionButton(
                      icon: Icons.call_outlined,
                      label: '\u0627\u062a\u0635\u0627\u0644',
                      onPressed: () => ExternalActionHelper.openPhone(
                        context,
                        phone: deal.storePhone,
                      ),
                    ),
                    _ActionButton(
                      icon: Icons.place_outlined,
                      label: '\u0627\u0644\u0645\u0648\u0642\u0639',
                      onPressed: () => ExternalActionHelper.openMap(
                        context,
                        latitude: deal.latitude,
                        longitude: deal.longitude,
                        address: deal.locationAddress,
                        missingMessage:
                            '\u0645\u0648\u0642\u0639 \u0627\u0644\u0645\u062a\u062c\u0631 \u063a\u064a\u0631 \u0645\u062a\u0648\u0641\u0631 \u062d\u0627\u0644\u064a\u0627\u064b',
                      ),
                    ),
                    _ActionButton(
                      icon: Icons.share_outlined,
                      label: '\u0645\u0634\u0627\u0631\u0643\u0629',
                      onPressed: () => showShareDealSheet(context, deal),
                    ),
                    _ActionButton(
                      icon: Icons.favorite_border,
                      label: '\u062d\u0641\u0638',
                      child: FavoriteActionButton(
                        type: FavoriteTargetType.offer,
                        id: deal.id,
                      ),
                    ),
                  ],
                ),
                TextButton.icon(
                  onPressed: () => _showMockAction(
                    context,
                    '\u0633\u064a\u062a\u0645 \u062a\u0641\u0639\u064a\u0644 \u0647\u0630\u0647 \u0627\u0644\u0645\u064a\u0632\u0629 \u0644\u0627\u062d\u0642\u0627\u064b',
                  ),
                  icon: const Icon(Icons.notifications_active_outlined),
                  label: const Text(
                      '\u0630\u0643\u0631\u0646\u064a \u0642\u0628\u0644 \u0627\u0646\u062a\u0647\u0627\u0621 \u0627\u0644\u0639\u0631\u0636'),
                ),
                const SizedBox(height: 6),
                TextButton.icon(
                  onPressed: () => showReportIssueSheet(context),
                  icon: const Icon(Icons.flag_outlined),
                  label: const Text(
                      '\u0627\u0644\u0625\u0628\u0644\u0627\u063a \u0639\u0646 \u0645\u0634\u0643\u0644\u0629'),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

MockDeal _dealWithStoreContact(MockDeal deal, PublicStore store) {
  return MockDeal(
    id: deal.id,
    title: deal.title,
    storeName: deal.storeName,
    category: deal.category,
    area: store.address?.trim().isNotEmpty == true ? store.address! : deal.area,
    discountLabel: deal.discountLabel,
    endsIn: deal.endsIn,
    availabilityNote: deal.availabilityNote,
    imageUrl: deal.imageUrl,
    storeId: deal.storeId,
    storeLogoImageUrl: deal.storeLogoImageUrl,
    categoryId: deal.categoryId,
    shareUrl: deal.shareUrl,
    deepLink: deal.deepLink,
    locationAddress: store.address,
    latitude: store.latitude,
    longitude: store.longitude,
    storePhone: store.phone,
    storeWhatsApp: store.whatsapp,
  );
}

void _showMockAction(BuildContext context, String message) {
  final feedback = _readableFeedbackMessage(message);
  late final BuildContext dialogContext;

  showGeneralDialog<void>(
    context: context,
    barrierColor: Colors.transparent,
    barrierDismissible: false,
    barrierLabel: 'feedback',
    transitionDuration: const Duration(milliseconds: 160),
    pageBuilder: (context, _, __) {
      dialogContext = context;
      return SafeArea(
        child: Align(
          alignment: Alignment.bottomCenter,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(18, 0, 18, 24),
            child: _SheetFeedback(message: feedback),
          ),
        ),
      );
    },
  );

  Future<void>.delayed(const Duration(seconds: 3), () {
    if (dialogContext.mounted) {
      Navigator.of(dialogContext).pop();
    }
  });
}

String _readableFeedbackMessage(String message) {
  if (!message.contains('\u00d8') && !message.contains('\u00d9')) {
    return message;
  }
  if (message.contains(
      '\u00d8\u00a7\u00d9\u0084\u00d8\u00a7\u00d8\u00aa\u00d8\u00b5\u00d8\u00a7\u00d9\u0084')) {
    return '\u0631\u0642\u0645 \u0627\u0644\u0647\u0627\u062a\u0641 \u063a\u064a\u0631 \u0645\u062a\u0648\u0641\u0631 \u062d\u0627\u0644\u064a\u0627\u064b';
  }
  if (message.contains(
      '\u00d9\u0088\u00d8\u00a7\u00d8\u00aa\u00d8\u00b3\u00d8\u00a7\u00d8\u00a8')) {
    return '\u0648\u0627\u062a\u0633\u0627\u0628 \u063a\u064a\u0631 \u0645\u062a\u0648\u0641\u0631 \u0644\u0647\u0630\u0627 \u0627\u0644\u0639\u0631\u0636 \u062d\u0627\u0644\u064a\u0627\u064b';
  }
  if (message.contains('\u00d9\u0085\u00d9\u0088\u00d9\u0082\u00d8\u00b9')) {
    return '\u0645\u0648\u0642\u0639 \u0627\u0644\u0639\u0631\u0636 \u063a\u064a\u0631 \u0645\u062a\u0648\u0641\u0631 \u062d\u0627\u0644\u064a\u0627\u064b';
  }
  return '\u0633\u064a\u062a\u0645 \u062a\u0641\u0639\u064a\u0644 \u0647\u0630\u0647 \u0627\u0644\u0645\u064a\u0632\u0629 \u0644\u0627\u062d\u0642\u0627\u064b';
}

class _SheetFeedback extends StatelessWidget {
  const _SheetFeedback({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color: AppColors.blueDark,
          borderRadius: BorderRadius.circular(18),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withAlpha(38),
              blurRadius: 20,
              offset: const Offset(0, 10),
            ),
          ],
        ),
        child: Text(
          message,
          textAlign: TextAlign.center,
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: Colors.white,
                fontWeight: FontWeight.w800,
                height: 1.35,
              ),
        ),
      ),
    );
  }
}

void showReportIssueSheet(BuildContext context) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (context) => const _ReportIssueSheet(),
  );
}

class _ReportIssueSheet extends StatefulWidget {
  const _ReportIssueSheet();

  @override
  State<_ReportIssueSheet> createState() => _ReportIssueSheetState();
}

class _ReportIssueSheetState extends State<_ReportIssueSheet> {
  String _selectedReason = 'العرض انتهى';
  bool _submitted = false;

  final _reasons = const [
    'العرض انتهى',
    'السعر غير صحيح',
    'الموقع غير صحيح',
    'المتجر لا يرد',
    'معلومات غير واضحة',
    'أخرى',
  ];

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      top: false,
      child: Container(
        padding: const EdgeInsets.fromLTRB(18, 10, 18, 22),
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
        child: _submitted
            ? Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const _SheetHandle(),
                  const SizedBox(height: 18),
                  const Icon(
                    Icons.check_circle_outline,
                    color: AppColors.green,
                    size: 48,
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'تم تسجيل البلاغ كتجربة محلية',
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w900,
                        ),
                  ),
                  const SizedBox(height: 16),
                  FilledButton(
                    onPressed: () => Navigator.of(context).pop(),
                    child: const Text('تم'),
                  ),
                ],
              )
            : Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const _SheetHandle(),
                  const SizedBox(height: 16),
                  Text(
                    'ما المشكلة في هذا العرض؟',
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          color: AppColors.ink,
                          fontWeight: FontWeight.w900,
                        ),
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (final reason in _reasons)
                        ChoiceChip(
                          label: Text(reason),
                          selected: _selectedReason == reason,
                          onSelected: (_) =>
                              setState(() => _selectedReason = reason),
                        ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    readOnly: true,
                    maxLines: 3,
                    decoration: InputDecoration(
                      labelText: 'ملاحظات اختيارية',
                      filled: true,
                      fillColor: AppColors.surface,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  FilledButton(
                    // TODO: Create DealReport in the database when backend APIs exist.
                    onPressed: () => setState(() => _submitted = true),
                    child: const Text('تسجيل البلاغ كتجربة'),
                  ),
                ],
              ),
      ),
    );
  }
}

class _SheetHandle extends StatelessWidget {
  const _SheetHandle();

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Container(
        width: 44,
        height: 5,
        decoration: BoxDecoration(
          color: AppColors.line,
          borderRadius: BorderRadius.circular(999),
        ),
      ),
    );
  }
}

class _HeroImage extends StatelessWidget {
  const _HeroImage({
    required this.dealId,
    required this.discountLabel,
    this.imageUrl,
    required this.onShare,
  });

  final String dealId;
  final String discountLabel;
  final String? imageUrl;
  final VoidCallback onShare;

  @override
  Widget build(BuildContext context) {
    final label = discountLabel.trim();

    return Stack(
      children: [
        Container(
          height: 170,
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
            boxShadow: [
              BoxShadow(
                color: AppColors.blue.withAlpha(34),
                blurRadius: 18,
                offset: const Offset(0, 9),
              ),
            ],
          ),
          clipBehavior: Clip.antiAlias,
          child: AffarioNetworkImage(
            imageUrl: imageUrl,
            fallback: const _HeroImageFallback(),
          ),
        ),
        if (label.isNotEmpty)
          Positioned(
            top: 12,
            right: 12,
            child: _Badge(label: label),
          ),
        Positioned(
          top: 10,
          left: 10,
          child: Row(
            children: [
              _CircleIcon(
                icon: Icons.favorite_border,
                tooltip: '\u062d\u0641\u0638',
                child: FavoriteActionButton(
                  type: FavoriteTargetType.offer,
                  id: dealId,
                  compact: true,
                ),
              ),
              const SizedBox(width: 8),
              _CircleIcon(
                icon: Icons.share_outlined,
                tooltip: '\u0645\u0634\u0627\u0631\u0643\u0629',
                onPressed: onShare,
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _HeroImageFallback extends StatelessWidget {
  const _HeroImageFallback();

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        Positioned(
          left: 20,
          bottom: 14,
          child: Icon(
            Icons.shopping_bag_rounded,
            size: 64,
            color: Colors.white.withAlpha(220),
          ),
        ),
        Positioned(
          right: -28,
          top: -28,
          child: Container(
            width: 124,
            height: 124,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: Colors.white.withAlpha(34),
            ),
          ),
        ),
      ],
    );
  }
}

class _DealDetailStateSheet extends StatelessWidget {
  const _DealDetailStateSheet({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      top: false,
      child: Container(
        padding: const EdgeInsets.fromLTRB(18, 10, 18, 22),
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const _SheetHandle(),
            const SizedBox(height: 24),
            Text(
              message,
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    color: AppColors.muted,
                    fontWeight: FontWeight.w800,
                  ),
            ),
            const SizedBox(height: 12),
          ],
        ),
      ),
    );
  }
}

class _ActionButton extends StatelessWidget {
  const _ActionButton({
    required this.icon,
    required this.label,
    this.onPressed,
    this.child,
  });

  final IconData icon;
  final String label;
  final VoidCallback? onPressed;
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    final child = this.child;
    if (child != null) {
      return SizedBox(width: double.infinity, child: child);
    }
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

class _Badge extends StatelessWidget {
  const _Badge({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 7),
      decoration: BoxDecoration(
        color: AppColors.red,
        borderRadius: BorderRadius.circular(15),
        boxShadow: [
          BoxShadow(
            color: AppColors.red.withAlpha(88),
            blurRadius: 14,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Text(
        label,
        style: const TextStyle(
          color: Colors.white,
          fontWeight: FontWeight.w900,
        ),
      ),
    );
  }
}

class _CircleIcon extends StatelessWidget {
  const _CircleIcon({
    required this.icon,
    required this.tooltip,
    this.onPressed,
    this.child,
  });

  final IconData icon;
  final String tooltip;
  final VoidCallback? onPressed;
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    final child = this.child;
    if (child != null) {
      return child;
    }
    return IconButton.filled(
      onPressed: onPressed,
      icon: Icon(icon),
      tooltip: tooltip,
      style: IconButton.styleFrom(
        backgroundColor: Colors.white,
        foregroundColor: AppColors.blue,
      ),
    );
  }
}

class _InfoChip extends StatelessWidget {
  const _InfoChip({
    required this.icon,
    required this.label,
    this.hot = false,
  });

  final IconData icon;
  final String label;
  final bool hot;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: BoxConstraints(
        maxWidth: MediaQuery.sizeOf(context).width - 56,
      ),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(
        color: hot ? AppColors.red.withAlpha(12) : AppColors.surface,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(
          color: hot ? AppColors.red.withAlpha(34) : AppColors.line,
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 16, color: hot ? AppColors.red : AppColors.blue),
          const SizedBox(width: 5),
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.labelMedium?.copyWith(
                    color: hot ? AppColors.red : AppColors.ink,
                    fontWeight: FontWeight.w800,
                  ),
            ),
          ),
        ],
      ),
    );
  }
}
