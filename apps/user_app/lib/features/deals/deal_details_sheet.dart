import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../../core/api/api_client.dart';
import '../../core/api/public_api_service.dart';
import '../../core/api/public_browsing_adapters.dart';
import '../../core/api/public_api_models.dart' show PublicStore;
import '../../core/mock_data/mock_models.dart';
import '../../core/state/recently_viewed_repository.dart';
import '../../core/utils/detail_open_reporter.dart';
import '../../core/widgets/affario_network_image.dart';
import '../../core/widgets/favorite_action_button.dart';
import '../../core/widgets/responsive_details_action_grid.dart';
import '../../core/widgets/store_logo_avatar.dart';
import '../../core/widgets/share_options_sheet.dart';
import '../../core/utils/external_action_helper.dart';
import '../../core/utils/directions_click_reporter.dart';
import '../stores/store_details_screen.dart';
import '../../core/utils/contact_click_reporter.dart';
import '../../core/utils/share_content.dart';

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
  final _openReporter = DetailOpenReporter();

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
    _recordOpen();
    if (mounted) {
      unawaited(RecentlyViewedRepository.instance.recordOffer(deal));
    }
    final storeId = response.data.store?.id;
    if (storeId == null || storeId.isEmpty) return deal;

    try {
      final storeResponse = await _api.fetchStoreDetail(storeId);
      return _dealWithStoreContact(
        deal,
        storeResponse.data,
        navigationFallback: widget.initialDeal,
      );
    } on ApiException {
      return deal;
    }
  }

  void _recordOpen() {
    _openReporter.record(() => _api.recordOfferDetailsOpen(widget.offerId));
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
                ? 'هذا العرض غير متاح حاليًا'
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
          builder: (_) => StoreDetailsScreen(
            store: storeToMock(response.data),
            offerBranchId: widget.deal.branchScopedBranchId,
          ),
        ),
      );
    } finally {
      api.close();
    }
  }

  @override
  Widget build(BuildContext context) {
    final deal = widget.deal;
    final isPaused = deal.status == 'paused';
    final isTemporarilyUnavailable =
        deal.status == 'unavailable' || deal.status == 'pending_review';
    final isUnavailable =
        isPaused || isTemporarilyUnavailable || deal.status == 'expired';
    final hasNavigationDestination = !isUnavailable &&
        ExternalActionHelper.hasNavigationDestination(
          latitude: deal.navigationLatitude,
          longitude: deal.navigationLongitude,
        );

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
                  deal: deal,
                  discountLabel: isPaused ? '' : deal.discountLabel,
                  imageUrl: deal.imageUrl,
                  onShare: () => showShareDealSheet(context, deal),
                ),
                const SizedBox(height: 9),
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
                const SizedBox(height: 2),
                InkWell(
                  key: ValueKey('offer-store-details-${deal.id}'),
                  onTap: deal.storeId == null ? null : _openStore,
                  borderRadius: BorderRadius.circular(10),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 2),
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
                const SizedBox(height: 8),
                if (isPaused) ...[
                  _PausedOfferNotice(reason: deal.pauseReason),
                  const SizedBox(height: 8),
                ] else if (isTemporarilyUnavailable) ...[
                  const _TemporaryUnavailableOfferNotice(),
                  const SizedBox(height: 8),
                ],
                _CompactOfferFacts(deal: deal),
                const SizedBox(height: 8),
                if (!isUnavailable) ...[
                  const _ReviewedByAffarioNote(),
                  const SizedBox(height: 8),
                ],
                _OfferScopeNotice(deal: deal),
                const SizedBox(height: 10),
                if (hasNavigationDestination) ...[
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.icon(
                      key: ValueKey('offer-directions-primary-${deal.id}'),
                      onPressed: () => ExternalActionHelper.openNavigation(
                        context,
                        latitude: deal.navigationLatitude,
                        longitude: deal.navigationLongitude,
                        onValidTap: () =>
                            DirectionsClickReporter.recordOffer(deal.id),
                      ),
                      icon: const Icon(Icons.navigation_outlined),
                      label: Text(
                        deal.branchScopedBranchId == null
                            ? 'الاتجاه إلى المتجر'
                            : 'الاتجاه إلى فرع العرض',
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                ],
                _OfferAvailabilityNote(message: deal.availabilityNote),
                const SizedBox(height: 8),
                Text(
                  'احفظ العرض لننبهك قبل انتهائه بيوم',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: AppColors.muted,
                        fontWeight: FontWeight.w700,
                      ),
                ),
                const SizedBox(height: 10),
                ResponsiveDetailsActionGrid(
                  children: [
                    if (!isUnavailable &&
                        ExternalActionHelper.hasWhatsAppDestination(
                          deal.storeWhatsApp,
                        ))
                      _ActionButton(
                        icon: Icons.chat_outlined,
                        label: '\u0648\u0627\u062a\u0633\u0627\u0628',
                        onPressed: () {
                          ContactClickReporter.recordOffer(
                            deal.id,
                            ContactClickReporter.whatsapp,
                          );
                          ExternalActionHelper.openWhatsApp(
                            context,
                            whatsapp: deal.storeWhatsApp,
                            message: offerWhatsAppMessage(deal),
                          );
                        },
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
                        offer: deal,
                      ),
                    ),
                  ],
                ),
                TextButton.icon(
                  onPressed: () => showReportIssueSheet(context, deal.id),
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

MockDeal _dealWithStoreContact(
  MockDeal deal,
  PublicStore store, {
  MockDeal? navigationFallback,
}) {
  return MockDeal(
    id: deal.id,
    title: deal.title,
    storeName: deal.storeName,
    category: deal.category,
    area: store.address?.trim().isNotEmpty == true ? store.address! : deal.area,
    discountLabel: deal.discountLabel,
    endsIn: deal.endsIn,
    availabilityNote: deal.availabilityNote,
    status: deal.status,
    pauseReason: deal.pauseReason,
    endDate: deal.endDate,
    imageUrl: deal.imageUrl,
    storeId: deal.storeId,
    storeLogoImageUrl: deal.storeLogoImageUrl,
    storeLogoThumbnailUrl: deal.storeLogoThumbnailUrl,
    categoryId: deal.categoryId,
    shareUrl: deal.shareUrl,
    deepLink: deal.deepLink,
    locationAddress: store.address,
    latitude: store.latitude,
    longitude: store.longitude,
    storePhone: store.phone,
    storeWhatsApp: store.whatsapp,
    nearestBranchId: deal.nearestBranchId,
    distanceKm: deal.distanceKm,
    branchScopedBranchId: deal.branchScopedBranchId,
    offerBranchName: deal.offerBranchName,
    offerBranchAddress: deal.offerBranchAddress,
    isStoreScoped: deal.isStoreScoped,
    navigationBranchId:
        deal.navigationBranchId ?? navigationFallback?.navigationBranchId,
    navigationLatitude:
        deal.navigationLatitude ?? navigationFallback?.navigationLatitude,
    navigationLongitude:
        deal.navigationLongitude ?? navigationFallback?.navigationLongitude,
  );
}

void showReportIssueSheet(
  BuildContext context,
  String offerId, {
  OfferReportSender? send,
}) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (context) => ReportIssueSheet(offerId: offerId, send: send),
  );
}

typedef OfferReportSender = Future<void> Function(
  String offerId,
  String reason,
  String? notes,
);

/// Report reasons shown to the customer, with the codes the server accepts.
const offerReportReasons = <(String, String)>[
  ('offer_ended', 'العرض انتهى'),
  ('wrong_price', 'السعر غير صحيح'),
  ('wrong_location', 'الموقع غير صحيح'),
  ('store_not_responding', 'المتجر لا يرد'),
  ('unclear_info', 'معلومات غير واضحة'),
  ('other', 'أخرى'),
];

class ReportIssueSheet extends StatefulWidget {
  const ReportIssueSheet({super.key, required this.offerId, this.send});

  final String offerId;
  final OfferReportSender? send;

  @override
  State<ReportIssueSheet> createState() => _ReportIssueSheetState();
}

class _ReportIssueSheetState extends State<ReportIssueSheet> {
  String _selectedReason = offerReportReasons.first.$1;
  final _notes = TextEditingController();
  bool _sending = false;
  bool _submitted = false;
  String? _error;

  @override
  void dispose() {
    _notes.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_sending) return;
    setState(() {
      _sending = true;
      _error = null;
    });
    try {
      final send = widget.send ?? _sendToServer;
      await send(widget.offerId, _selectedReason, _notes.text);
      if (mounted) setState(() => _submitted = true);
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _error = error.statusCode == 429
            ? 'أرسلت بلاغات كثيرة على هذا العرض. شكراً لك، سنراجعها.'
            : 'تعذر إرسال البلاغ حالياً. حاول مرة أخرى.';
      });
    } catch (_) {
      if (mounted) {
        setState(() => _error = 'تعذر إرسال البلاغ حالياً. حاول مرة أخرى.');
      }
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  static Future<void> _sendToServer(
    String offerId,
    String reason,
    String? notes,
  ) async {
    final api = PublicApiService();
    try {
      await api.reportOffer(offerId, reason: reason, notes: notes);
    } finally {
      api.close();
    }
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      top: false,
      child: Padding(
        padding: EdgeInsets.only(
          bottom: MediaQuery.viewInsetsOf(context).bottom,
        ),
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
                      'شكراً، وصلنا بلاغك',
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                            fontWeight: FontWeight.w900,
                          ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'سيراجعه فريق أفاريو ويتواصل مع المتجر إذا لزم.',
                      textAlign: TextAlign.center,
                      style: Theme.of(context)
                          .textTheme
                          .bodyMedium
                          ?.copyWith(color: AppColors.muted),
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
                        for (final (code, label) in offerReportReasons)
                          ChoiceChip(
                            label: Text(label),
                            selected: _selectedReason == code,
                            onSelected: _sending
                                ? null
                                : (_) => setState(() => _selectedReason = code),
                          ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    TextField(
                      controller: _notes,
                      enabled: !_sending,
                      maxLines: 3,
                      maxLength: 300,
                      decoration: InputDecoration(
                        labelText: 'ملاحظات اختيارية',
                        hintText: 'مثلاً: المتجر قال إن العرض انتهى أمس',
                        filled: true,
                        fillColor: AppColors.surface,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(16),
                        ),
                      ),
                    ),
                    if (_error != null) ...[
                      const SizedBox(height: 6),
                      Text(
                        _error!,
                        style: const TextStyle(
                          color: AppColors.red,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                    const SizedBox(height: 10),
                    FilledButton(
                      onPressed: _sending ? null : _submit,
                      child:
                          Text(_sending ? 'جاري الإرسال...' : 'إرسال البلاغ'),
                    ),
                  ],
                ),
        ),
      ),
    );
  }
}

/// Every public offer is checked by the Affario team before it appears, so
/// the app says so. Customers can still report a problem from the same sheet.
class _ReviewedByAffarioNote extends StatelessWidget {
  const _ReviewedByAffarioNote();

  @override
  Widget build(BuildContext context) {
    return Row(
      key: const ValueKey('offer-reviewed-note'),
      children: [
        const Icon(Icons.verified_outlined, color: AppColors.green, size: 18),
        const SizedBox(width: 6),
        Expanded(
          child: Text(
            'راجع فريق أفاريو هذا العرض قبل نشره',
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: AppColors.ink,
                  fontWeight: FontWeight.w700,
                ),
          ),
        ),
      ],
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
    required this.deal,
    required this.discountLabel,
    this.imageUrl,
    required this.onShare,
  });

  final MockDeal deal;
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
                  id: deal.id,
                  offer: deal,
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

class _PausedOfferNotice extends StatelessWidget {
  const _PausedOfferNotice({this.reason});

  final String? reason;

  @override
  Widget build(BuildContext context) {
    const messages = {
      'OUT_OF_STOCK': 'نفدت الكمية مؤقتًا، وقد يعود العرض لاحقًا.',
      'TEMPORARILY_UNAVAILABLE': 'هذا العرض غير متاح حاليًا.',
      'UPDATING_OFFER': 'يتم تحديث تفاصيل هذا العرض.',
      'BACK_SOON': 'سيعود هذا العرض قريبًا.',
      'PAUSED_BY_STORE': 'هذا العرض متوقف مؤقتًا من قبل المتجر.',
    };
    return DecoratedBox(
      decoration: BoxDecoration(
        color: AppColors.ink,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.gold.withAlpha(190)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Icon(Icons.pause_circle_filled_rounded,
                color: AppColors.gold, size: 28),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'هذا العرض غير متاح حاليًا',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          color: Colors.white,
                          fontWeight: FontWeight.w900,
                        ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    'متوقف مؤقتًا من قبل المتجر',
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: AppColors.gold,
                          fontWeight: FontWeight.w800,
                        ),
                  ),
                  const SizedBox(height: 5),
                  Text(
                    messages[reason] ?? 'هذا العرض غير متاح حاليًا.',
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: Colors.white.withAlpha(220),
                          fontWeight: FontWeight.w700,
                        ),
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

class _TemporaryUnavailableOfferNotice extends StatelessWidget {
  const _TemporaryUnavailableOfferNotice();

  @override
  Widget build(BuildContext context) => DecoratedBox(
        decoration: BoxDecoration(
          color: AppColors.surface,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppColors.line),
        ),
        child: const Padding(
          padding: EdgeInsets.all(14),
          child: Row(
            children: [
              Icon(Icons.info_outline, color: AppColors.muted),
              SizedBox(width: 10),
              Expanded(
                child: Text(
                  'هذا العرض غير متاح حاليًا. قد تتغير تفاصيله أو يعود لاحقًا.',
                  style: TextStyle(
                    color: AppColors.muted,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ),
        ),
      );
}

class _OfferScopeNotice extends StatelessWidget {
  const _OfferScopeNotice({required this.deal});

  final MockDeal deal;

  @override
  Widget build(BuildContext context) {
    final branchId = deal.branchScopedBranchId;
    if (branchId == null) {
      if (!deal.isStoreScoped) return const SizedBox.shrink();
      return const _OfferScopeChip(
        icon: Icons.storefront_outlined,
        label: 'متوفر لدى المتجر',
      );
    }
    final branchName = deal.offerBranchName?.trim();
    final branchAddress = deal.offerBranchAddress?.trim();
    final description = [
      if (branchName != null && branchName.isNotEmpty) branchName,
      if (branchAddress != null && branchAddress.isNotEmpty) branchAddress,
    ].join(' • ');
    if (description.isEmpty) return const SizedBox.shrink();
    return _OfferScopeChip(
      icon: Icons.location_on_outlined,
      label: 'متوفر في فرع: $description',
    );
  }
}

class _OfferScopeChip extends StatelessWidget {
  const _OfferScopeChip({required this.icon, required this.label});

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) => Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
        decoration: BoxDecoration(
          color: AppColors.blue.withAlpha(10),
          borderRadius: BorderRadius.circular(12),
        ),
        child: _CompactOfferFact(icon: icon, label: label),
      );
}

class _CompactOfferFacts extends StatelessWidget {
  const _CompactOfferFacts({required this.deal});

  final MockDeal deal;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
        decoration: BoxDecoration(
          color: AppColors.surface,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: AppColors.line),
        ),
        child: Column(
          children: [
            _CompactOfferFact(
              icon: Icons.place_outlined,
              label: deal.locationAddress?.trim().isNotEmpty == true
                  ? deal.locationAddress!
                  : deal.area,
            ),
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 6),
              child: Divider(height: 1, color: AppColors.line),
            ),
            Row(
              children: [
                Expanded(
                  child: _CompactOfferFact(
                    icon: Icons.category_outlined,
                    label: deal.category,
                  ),
                ),
                const SizedBox(width: 10),
                Container(width: 1, height: 18, color: AppColors.line),
                const SizedBox(width: 10),
                Expanded(
                  child: _CompactOfferFact(
                    icon: Icons.schedule_outlined,
                    label: deal.endsIn,
                    color: AppColors.red,
                  ),
                ),
              ],
            ),
          ],
        ),
      );
}

class _CompactOfferFact extends StatelessWidget {
  const _CompactOfferFact({
    required this.icon,
    required this.label,
    this.color = AppColors.blue,
  });

  final IconData icon;
  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) => Row(
        children: [
          Icon(icon, size: 15, color: color),
          const SizedBox(width: 5),
          Expanded(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.labelMedium?.copyWith(
                    color: AppColors.ink,
                    fontWeight: FontWeight.w800,
                  ),
            ),
          ),
        ],
      );
}

class _OfferAvailabilityNote extends StatelessWidget {
  const _OfferAvailabilityNote({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) => Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Padding(
            padding: EdgeInsets.only(top: 2),
            child: Icon(
              Icons.info_outline,
              size: 16,
              color: AppColors.muted,
            ),
          ),
          const SizedBox(width: 6),
          Expanded(
            child: Text(
              message,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppColors.muted,
                    height: 1.3,
                    fontWeight: FontWeight.w600,
                  ),
            ),
          ),
        ],
      );
}
