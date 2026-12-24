import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/router/app_routes.dart';
import '../../app/theme/app_colors.dart';
import '../../core/api/user_alerts_api_service.dart';
import '../../core/state/alerts_controller.dart';
import '../../core/widgets/empty_state.dart';
import '../deals/deal_details_sheet.dart';

typedef OpenOffer = void Function(BuildContext context, String offerId);

class AlertsScreen extends StatefulWidget {
  const AlertsScreen({super.key, this.controller, this.openOffer, this.now});

  final AlertsController? controller;
  final OpenOffer? openOffer;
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
    if (!alert.opensOffer) return;
    final open = widget.openOffer ??
        (context, id) => showPublicDealDetailsSheet(context, id);
    open(context, alert.entityId!);
  }

  @override
  Widget build(BuildContext context) {
    final hasUnread = _controller.alerts.any((alert) => !alert.read);
    return Scaffold(
      appBar: AppBar(
        title: const Text('التنبيهات'),
        actions: [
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
                  ending ? Icons.timer_outlined : Icons.local_offer_outlined,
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
