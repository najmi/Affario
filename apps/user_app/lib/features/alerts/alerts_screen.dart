import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/router/app_routes.dart';
import '../../app/theme/app_colors.dart';
import '../../core/api/user_alerts_api_service.dart';
import '../../core/state/alerts_controller.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/api/public_api_service.dart';
import '../../core/api/public_browsing_adapters.dart';
import '../deals/deal_details_sheet.dart';
import '../favorites/favorites_screen.dart';
import '../stores/store_details_screen.dart';

typedef OpenOffer = void Function(BuildContext context, String offerId);
typedef OpenStore = Future<void> Function(BuildContext context, String storeId);
typedef OpenFavorites = void Function(BuildContext context);

class AlertsScreen extends StatefulWidget {
  const AlertsScreen({
    super.key,
    this.controller,
    this.openOffer,
    this.openStore,
    this.openFavorites,
    this.now,
  });

  final AlertsController? controller;
  final OpenOffer? openOffer;
  final OpenStore? openStore;
  final OpenFavorites? openFavorites;
  final DateTime Function()? now;

  @override
  State<AlertsScreen> createState() => _AlertsScreenState();
}

class _AlertsScreenState extends State<AlertsScreen> {
  late final AlertsController _controller =
      widget.controller ?? AlertsController.instance;
  late Future<void> _loading = _controller.load();

  @override
  void initState() {
    super.initState();
    _controller.addListener(_onChanged);
  }

  @override
  void dispose() {
    _controller.removeListener(_onChanged);
    super.dispose();
  }

  void _onChanged() {
    if (mounted) setState(() {});
  }

  void _retry() {
    setState(() => _loading = _controller.load());
  }

  void _open(UserAlert alert) {
    unawaited(_controller.markRead(alert));
    if (alert.opensOffer) {
      final open = widget.openOffer ??
          (context, id) => showPublicDealDetailsSheet(context, id);
      open(context, alert.entityId!);
    } else if (alert.opensStore) {
      final open = widget.openStore ?? _openStoreById;
      unawaited(open(context, alert.entityId!));
    } else if (alert.opensFavorites) {
      final open = widget.openFavorites ?? _openSavedOffers;
      open(context);
    }
  }

  static Future<void> _openStoreById(BuildContext context, String id) async {
    final api = PublicApiService();
    try {
      final response = await api.fetchStoreDetail(id);
      if (!context.mounted) return;
      await Navigator.of(context).push(
        MaterialPageRoute<void>(
          builder: (_) => StoreDetailsScreen(store: storeToMock(response.data)),
        ),
      );
    } catch (_) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('تعذر فتح المتجر حالياً')),
      );
    } finally {
      api.close();
    }
  }

  static void _openSavedOffers(BuildContext context) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => Scaffold(
          appBar: AppBar(title: const Text('المفضلة')),
          body: const FavoritesScreen(),
        ),
      ),
    );
  }

  void _openSettings() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (_) => AlertSettingsSheet(controller: _controller),
    );
  }

  @override
  Widget build(BuildContext context) {
    final hasUnread = _controller.alerts.any((alert) => !alert.read);
    return Scaffold(
      appBar: AppBar(
        title: const Text('التنبيهات'),
        actions: [
          if (_controller.isSignedIn)
            IconButton(
              tooltip: 'إعدادات التنبيهات',
              icon: const Icon(Icons.tune_rounded),
              onPressed: _openSettings,
            ),
          if (hasUnread)
            TextButton(
              onPressed: () => unawaited(_controller.markAllRead()),
              child: const Text('تعليم الكل كمقروء'),
            ),
        ],
      ),
      body: !_controller.isSignedIn
          ? _SignedOut()
          : FutureBuilder<void>(
              future: _loading,
              builder: (context, snapshot) {
                if (snapshot.connectionState != ConnectionState.done) {
                  return const Center(child: CircularProgressIndicator());
                }
                if (snapshot.hasError && _controller.alerts.isEmpty) {
                  return Padding(
                    padding: const EdgeInsets.all(18),
                    child: Center(
                      child: EmptyState(
                        title: 'تعذر تحميل التنبيهات',
                        message: 'تحقق من الاتصال ثم حاول مرة أخرى.',
                        icon: Icons.wifi_off_rounded,
                        actionLabel: 'إعادة المحاولة',
                        onAction: _retry,
                      ),
                    ),
                  );
                }
                final alerts = _controller.alerts;
                if (alerts.isEmpty) {
                  return const Padding(
                    padding: EdgeInsets.all(18),
                    child: Center(
                      child: EmptyState(
                        title: 'لا توجد تنبيهات بعد',
                        message:
                            'تابع متاجرك المفضلة واحفظ العروض التي تعجبك، وسننبهك عندما تنشر عروضاً جديدة وقبل انتهاء ما حفظته بيوم.',
                        icon: Icons.notifications_none_rounded,
                      ),
                    ),
                  );
                }
                return RefreshIndicator(
                  onRefresh: () async {
                    _retry();
                    await _loading;
                  },
                  child: ListView.separated(
                    padding: const EdgeInsets.fromLTRB(12, 12, 12, 32),
                    itemCount: alerts.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 8),
                    itemBuilder: (context, index) => _AlertTile(
                      alert: alerts[index],
                      now: (widget.now ?? DateTime.now)(),
                      onTap: () => _open(alerts[index]),
                    ),
                  ),
                );
              },
            ),
    );
  }
}

/// Lets the person choose which alerts they get.
class AlertSettingsSheet extends StatefulWidget {
  const AlertSettingsSheet({super.key, required this.controller});

  final AlertsController controller;

  @override
  State<AlertSettingsSheet> createState() => _AlertSettingsSheetState();
}

class _AlertSettingsSheetState extends State<AlertSettingsSheet> {
  AlertSettings? _settings;
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    widget.controller.loadSettings().then((value) {
      if (mounted) setState(() => _settings = value);
    }).catchError((Object _) {
      if (mounted) {
        setState(() {
          _settings = const AlertSettings(newOffers: true, offerEnding: true);
          _error = 'تعذر تحميل الإعدادات. تحقق من الاتصال.';
        });
      }
    });
  }

  Future<void> _update({bool? newOffers, bool? offerEnding}) async {
    final previous = _settings!;
    setState(() {
      _saving = true;
      _error = null;
      _settings = AlertSettings(
        newOffers: newOffers ?? previous.newOffers,
        offerEnding: offerEnding ?? previous.offerEnding,
      );
    });
    try {
      final saved = await widget.controller.updateSettings(
        newOffers: newOffers,
        offerEnding: offerEnding,
      );
      if (mounted) setState(() => _settings = saved);
    } catch (_) {
      if (mounted) {
        setState(() {
          _settings = previous;
          _error = 'تعذر حفظ التغيير. حاول مرة أخرى.';
        });
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final settings = _settings;
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(8, 0, 8, 16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Text(
                'التنبيهات التي تصلك',
                style: Theme.of(context)
                    .textTheme
                    .titleMedium
                    ?.copyWith(fontWeight: FontWeight.w800),
              ),
            ),
            const SizedBox(height: 4),
            if (settings == null)
              const Padding(
                padding: EdgeInsets.all(24),
                child: Center(child: CircularProgressIndicator()),
              )
            else ...[
              SwitchListTile(
                key: const ValueKey('alerts-new-offers-switch'),
                value: settings.newOffers,
                onChanged:
                    _saving ? null : (value) => _update(newOffers: value),
                title: const Text('عروض جديدة من متاجري'),
                subtitle: const Text(
                  'تنبيه واحد لكل متجر في اليوم، و3 تنبيهات كحد أقصى يومياً',
                ),
              ),
              SwitchListTile(
                key: const ValueKey('alerts-offer-ending-switch'),
                value: settings.offerEnding,
                onChanged:
                    _saving ? null : (value) => _update(offerEnding: value),
                title: const Text('تذكير قبل انتهاء المحفوظ'),
                subtitle: const Text(
                  'تذكير واحد في اليوم بالعروض المحفوظة التي تنتهي غداً',
                ),
              ),
            ],
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
              child: Text(
                _error ?? 'لا نرسل تنبيهات بين 10 مساءً و9 صباحاً.',
                style: TextStyle(
                  color: _error == null ? AppColors.muted : AppColors.red,
                  fontWeight:
                      _error == null ? FontWeight.w500 : FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SignedOut extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(18),
      child: Center(
        child: EmptyState(
          title: 'سجّل الدخول لتصلك التنبيهات',
          message:
              'بعد تسجيل الدخول ننبهك بالعروض الجديدة من المتاجر التي تتابعها، وقبل انتهاء العروض التي حفظتها.',
          icon: Icons.notifications_active_outlined,
          actionLabel: 'تسجيل الدخول',
          onAction: () => Navigator.of(context).pushNamed(AppRoutes.login),
        ),
      ),
    );
  }
}

class _AlertTile extends StatelessWidget {
  const _AlertTile({
    required this.alert,
    required this.now,
    required this.onTap,
  });

  final UserAlert alert;
  final DateTime now;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final ending = alert.type == UserAlert.favoriteOfferEnding;
    final theme = Theme.of(context);
    return Material(
      color: alert.read ? Colors.white : const Color(0xFFF0F5FF),
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppColors.line),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              CircleAvatar(
                radius: 20,
                backgroundColor:
                    ending ? const Color(0xFFFFF4D6) : const Color(0xFFE5EDFF),
                child: Icon(
                  ending
                      ? Icons.timer_outlined
                      : alert.opensStore
                          ? Icons.storefront_outlined
                          : Icons.local_offer_outlined,
                  color: ending ? const Color(0xFFB45309) : AppColors.blue,
                  size: 20,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      alert.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.titleSmall?.copyWith(
                        fontWeight:
                            alert.read ? FontWeight.w600 : FontWeight.w800,
                      ),
                    ),
                    if ((alert.body ?? '').isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        alert.body!,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.bodyMedium
                            ?.copyWith(color: AppColors.muted),
                      ),
                    ],
                    const SizedBox(height: 4),
                    Text(
                      alertTimeLabel(alert.createdAt, now),
                      style: theme.textTheme.bodySmall
                          ?.copyWith(color: AppColors.muted),
                    ),
                  ],
                ),
              ),
              if (!alert.read)
                Container(
                  key: const ValueKey('alert-unread-dot'),
                  margin: const EdgeInsets.only(top: 6, right: 6),
                  width: 9,
                  height: 9,
                  decoration: const BoxDecoration(
                    color: AppColors.blue,
                    shape: BoxShape.circle,
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

/// A short Arabic "how long ago" label.
String alertTimeLabel(DateTime createdAt, DateTime now) {
  final difference = now.difference(createdAt.toLocal());
  if (difference.inMinutes < 1) return 'الآن';
  if (difference.inMinutes < 60) {
    final minutes = difference.inMinutes;
    if (minutes == 1) return 'منذ دقيقة';
    if (minutes == 2) return 'منذ دقيقتين';
    if (minutes <= 10) return 'منذ $minutes دقائق';
    return 'منذ $minutes دقيقة';
  }
  if (difference.inHours < 24) {
    final hours = difference.inHours;
    if (hours == 1) return 'منذ ساعة';
    if (hours == 2) return 'منذ ساعتين';
    if (hours <= 10) return 'منذ $hours ساعات';
    return 'منذ $hours ساعة';
  }
  final days = difference.inDays;
  if (days == 1) return 'أمس';
  if (days == 2) return 'منذ يومين';
  if (days <= 10) return 'منذ $days أيام';
  return 'منذ $days يوماً';
}
