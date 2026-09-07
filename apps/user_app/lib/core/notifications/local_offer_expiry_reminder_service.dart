import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:timezone/data/latest.dart' as tz;
import 'package:timezone/timezone.dart' as tz;

import '../mock_data/mock_models.dart';

class OfferExpiryReminder {
  const OfferExpiryReminder({
    required this.offerId,
    required this.offerTitle,
    required this.scheduledFor,
  });

  final String offerId;
  final String offerTitle;
  final DateTime scheduledFor;
}

abstract class OfferExpiryReminderScheduler {
  Future<bool> notificationsEnabled();
  Future<bool> requestPermission();
  Future<void> schedule(OfferExpiryReminder reminder);
  Future<void> cancel(String offerId);
}

class LocalOfferExpiryReminderService {
  LocalOfferExpiryReminderService({
    OfferExpiryReminderScheduler? scheduler,
    NotificationPermissionPreferenceStore? preferences,
    bool? supportedPlatform,
  })  : _scheduler = scheduler ?? _FlutterOfferExpiryReminderScheduler(),
        _preferences = preferences ?? NotificationPermissionPreferences(),
        _supportedPlatform =
            supportedPlatform ?? (!kIsWeb && Platform.isAndroid);

  static final instance = LocalOfferExpiryReminderService();

  final OfferExpiryReminderScheduler _scheduler;
  final NotificationPermissionPreferenceStore _preferences;
  final bool _supportedPlatform;

  Future<bool> scheduleForFavorite(MockDeal offer, {DateTime? now}) async {
    if (!_supportedPlatform) return false;
    final scheduledFor = reminderTimeFor(offer.endDate, now: now);
    if (scheduledFor == null) {
      await cancelForOffer(offer.id);
      return false;
    }
    try {
      if (!await _canNotify()) return false;
      await _scheduler.schedule(
        OfferExpiryReminder(
          offerId: offer.id,
          offerTitle: offer.title,
          scheduledFor: scheduledFor,
        ),
      );
      return true;
    } catch (_) {
      return false;
    }
  }

  Future<void> cancelForOffer(String offerId) async {
    if (!_supportedPlatform) return;
    try {
      await _scheduler.cancel(offerId);
    } catch (_) {
      // Never let reminder cleanup affect the completed favorite action.
    }
  }

  Future<bool> _canNotify() async {
    if (await _scheduler.notificationsEnabled()) return true;
    if (await _preferences.wasPrompted()) return false;
    await _preferences.markPrompted();
    return _scheduler.requestPermission();
  }

  /// An offer remains active through its final calendar day. Its date-only
  /// expiry boundary is the next local midnight, so notify at 23:59 on the
  /// preceding day (roughly 24 hours before) and never in the past.
  static DateTime? reminderTimeFor(String? endDate, {DateTime? now}) {
    if (endDate == null || endDate.trim().isEmpty) return null;
    final parsed = DateTime.tryParse(endDate);
    if (parsed == null) return null;
    final expiryBoundary = DateTime(parsed.year, parsed.month, parsed.day + 1);
    final reminder =
        expiryBoundary.subtract(const Duration(days: 1, minutes: 1));
    return reminder.isAfter(now ?? DateTime.now()) ? reminder : null;
  }
}

abstract class NotificationPermissionPreferenceStore {
  Future<bool> wasPrompted();
  Future<void> markPrompted();
}

class NotificationPermissionPreferences
    implements NotificationPermissionPreferenceStore {
  NotificationPermissionPreferences({FlutterSecureStorage? storage})
      : _storage = storage ?? const FlutterSecureStorage();

  static const _key = 'affario.notification_permission_prompted.v1';
  final FlutterSecureStorage _storage;

  @override
  Future<bool> wasPrompted() async => (await _storage.read(key: _key)) == '1';

  @override
  Future<void> markPrompted() => _storage.write(key: _key, value: '1');
}

class _FlutterOfferExpiryReminderScheduler
    implements OfferExpiryReminderScheduler {
  final _plugin = FlutterLocalNotificationsPlugin();
  bool _initialized = false;

  Future<void> _initialize() async {
    if (_initialized) return;
    tz.initializeTimeZones();
    await _plugin.initialize(
      settings: const InitializationSettings(
        android: AndroidInitializationSettings('@mipmap/ic_launcher'),
      ),
    );
    _initialized = true;
  }

  @override
  Future<bool> notificationsEnabled() async {
    await _initialize();
    final android = _plugin.resolvePlatformSpecificImplementation<
        AndroidFlutterLocalNotificationsPlugin>();
    return await android?.areNotificationsEnabled() ?? false;
  }

  @override
  Future<bool> requestPermission() async {
    await _initialize();
    final android = _plugin.resolvePlatformSpecificImplementation<
        AndroidFlutterLocalNotificationsPlugin>();
    return await android?.requestNotificationsPermission() ?? false;
  }

  @override
  Future<void> schedule(OfferExpiryReminder reminder) async {
    await _initialize();
    await _plugin.zonedSchedule(
      id: _notificationId(reminder.offerId),
      title: 'عرض مفضل ينتهي قريباً',
      body: 'ينتهي عرض ${reminder.offerTitle} غداً.',
      scheduledDate: tz.TZDateTime.from(reminder.scheduledFor, tz.local),
      notificationDetails: const NotificationDetails(
        android: AndroidNotificationDetails(
          'favorite_offer_expiry',
          'تذكيرات العروض المفضلة',
          channelDescription: 'تذكيرات العروض المحفوظة قبل انتهائها',
          importance: Importance.defaultImportance,
          priority: Priority.defaultPriority,
        ),
      ),
      androidScheduleMode: AndroidScheduleMode.inexactAllowWhileIdle,
      payload: 'offer:${reminder.offerId}',
    );
  }

  @override
  Future<void> cancel(String offerId) async {
    await _initialize();
    await _plugin.cancel(id: _notificationId(offerId));
  }
}

int _notificationId(String offerId) {
  var hash = 17;
  for (final unit in offerId.codeUnits) {
    hash = (hash * 31 + unit) & 0x3fffffff;
  }
  return hash;
}
