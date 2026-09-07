import 'package:flutter_test/flutter_test.dart';

import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/core/notifications/local_offer_expiry_reminder_service.dart';

void main() {
  final now = DateTime(2026, 8, 21, 10);

  test('schedules one stable reminder for a future favorite offer', () async {
    final scheduler = _FakeScheduler(enabled: true);
    final service = _service(scheduler: scheduler);

    final scheduled = await service.scheduleForFavorite(
      _offer(endDate: '2026-08-23'),
      now: now,
    );

    expect(scheduled, isTrue);
    expect(scheduler.reminders, hasLength(1));
    expect(
        scheduler.reminders.single.scheduledFor, DateTime(2026, 8, 22, 23, 59));
  });

  test('rescheduling the same favorite replaces its stable reminder', () async {
    final scheduler = _FakeScheduler(enabled: true);
    final service = _service(scheduler: scheduler);
    final offer = _offer(endDate: '2026-08-23');

    await service.scheduleForFavorite(offer, now: now);
    await service.scheduleForFavorite(offer, now: now);

    expect(scheduler.reminders, hasLength(1));
  });

  test('cancels the reminder when the offer is removed from favorites',
      () async {
    final scheduler = _FakeScheduler(enabled: true);
    final service = _service(scheduler: scheduler);

    await service.cancelForOffer('offer-1');

    expect(scheduler.cancelledOfferIds, ['offer-1']);
  });

  test('does not schedule expired or same-day offers', () async {
    final scheduler = _FakeScheduler(enabled: true);
    final service = _service(scheduler: scheduler);

    expect(
      await service.scheduleForFavorite(_offer(endDate: '2026-08-20'),
          now: now),
      isFalse,
    );
    expect(
      await service.scheduleForFavorite(_offer(endDate: '2026-08-21'),
          now: now),
      isFalse,
    );
    expect(scheduler.reminders, isEmpty);
  });

  test('requests permission once and does not schedule when denied', () async {
    final scheduler = _FakeScheduler(enabled: false, permissionResult: false);
    final preferences = _FakePreferences();
    final service = _service(scheduler: scheduler, preferences: preferences);

    expect(
      await service.scheduleForFavorite(_offer(endDate: '2026-08-23'),
          now: now),
      isFalse,
    );
    expect(
      await service.scheduleForFavorite(_offer(endDate: '2026-08-24'),
          now: now),
      isFalse,
    );
    expect(scheduler.permissionRequests, 1);
    expect(scheduler.reminders, isEmpty);
  });
}

LocalOfferExpiryReminderService _service({
  required _FakeScheduler scheduler,
  _FakePreferences? preferences,
}) {
  return LocalOfferExpiryReminderService(
    scheduler: scheduler,
    preferences: preferences ?? _FakePreferences(),
    supportedPlatform: true,
  );
}

MockDeal _offer({required String endDate}) => MockDeal(
      id: 'offer-1',
      title: 'عرض الاختبار',
      storeName: 'متجر الاختبار',
      category: 'تسوق',
      area: 'طرابلس',
      discountLabel: '20%',
      endsIn: 'ينتهي قريباً',
      availabilityNote: 'متاح',
      endDate: endDate,
    );

class _FakeScheduler implements OfferExpiryReminderScheduler {
  _FakeScheduler({required this.enabled, this.permissionResult = true});

  final bool enabled;
  final bool permissionResult;
  final Map<String, OfferExpiryReminder> _byOfferId = {};
  final List<String> cancelledOfferIds = [];
  int permissionRequests = 0;

  List<OfferExpiryReminder> get reminders => _byOfferId.values.toList();

  @override
  Future<void> cancel(String offerId) async {
    cancelledOfferIds.add(offerId);
    _byOfferId.remove(offerId);
  }

  @override
  Future<bool> notificationsEnabled() async => enabled;

  @override
  Future<bool> requestPermission() async {
    permissionRequests++;
    return permissionResult;
  }

  @override
  Future<void> schedule(OfferExpiryReminder reminder) async {
    _byOfferId[reminder.offerId] = reminder;
  }
}

class _FakePreferences implements NotificationPermissionPreferenceStore {
  bool prompted = false;

  @override
  Future<void> markPrompted() async => prompted = true;

  @override
  Future<bool> wasPrompted() async => prompted;
}
