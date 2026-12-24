import 'package:affario_user_app/core/api/api_client.dart';
import 'package:affario_user_app/core/api/user_alerts_api_service.dart';
import 'package:affario_user_app/core/api/user_auth_api_service.dart';
import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/core/state/alerts_controller.dart';
import 'package:affario_user_app/core/state/followed_stores_repository.dart';
import 'package:affario_user_app/core/storage/auth_token_store_base.dart';
import 'package:affario_user_app/core/storage/followed_stores_store.dart';
import 'package:affario_user_app/core/widgets/follow_store_button.dart';
import 'package:affario_user_app/features/alerts/alerts_screen.dart';
import 'package:affario_user_app/features/auth/auth_session.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('alert parsing and labels', () {
    test('reads an alert from the server', () {
      final alert = UserAlert.fromJson({
        'id': 'a1',
        'type': 'followed_store_new_offer',
        'title': 'عرض جديد من مقهى روق',
        'body': 'خصم القهوة',
        'entityType': 'offer',
        'entityId': 'offer-1',
        'createdAt': '2026-12-24T10:00:00.000Z',
        'read': false,
      })!;

      expect(alert.opensOffer, isTrue);
      expect(alert.read, isFalse);
      expect(alert.copyWith(read: true).read, isTrue);
      expect(UserAlert.fromJson({'id': 1}), isNull);
    });

    test('says how long ago in natural Arabic', () {
      final now = DateTime(2026, 12, 24, 12);
      expect(alertTimeLabel(now.subtract(const Duration(seconds: 20)), now),
          'الآن');
      expect(alertTimeLabel(now.subtract(const Duration(minutes: 2)), now),
          'منذ دقيقتين');
      expect(alertTimeLabel(now.subtract(const Duration(minutes: 5)), now),
          'منذ 5 دقائق');
      expect(alertTimeLabel(now.subtract(const Duration(hours: 1)), now),
          'منذ ساعة');
      expect(alertTimeLabel(now.subtract(const Duration(hours: 15)), now),
          'منذ 15 ساعة');
      expect(alertTimeLabel(now.subtract(const Duration(days: 1)), now), 'أمس');
      expect(alertTimeLabel(now.subtract(const Duration(days: 4)), now),
          'منذ 4 أيام');
    });
  });

  group('following a store', () {
    test('also saves the follow on the account so alerts arrive', () async {
      final calls = <String>[];
      final repository = FollowedStoresRepository(
        store: _MemoryFollowStore(),
        serverSync: (id, follow) async => calls.add('$id:$follow'),
      );

      await repository.follow(_store('store-a'));
      await repository.unfollow('store-a');
      await Future<void>.delayed(Duration.zero);

      expect(calls, ['store-a:true', 'store-a:false']);
    });

    test('keeps the follow on the phone when the server call fails', () async {
      final repository = FollowedStoresRepository(
        store: _MemoryFollowStore(),
        serverSync: (_, __) async => throw Exception('offline'),
      );

      await repository.follow(_store('store-a'));
      await Future<void>.delayed(Duration.zero);

      expect(repository.isFollowed('store-a'), isTrue);
    });

    test('sends every phone follow after signing in', () async {
      final calls = <String>[];
      final repository = FollowedStoresRepository(
        store: _MemoryFollowStore(),
        serverSync: (id, follow) async => calls.add(id),
      );
      await repository.follow(_store('store-a'));
      await repository.follow(_store('store-b'));
      await Future<void>.delayed(Duration.zero);
      calls.clear();

      await repository.syncAllToServer();

      expect(calls, unorderedEquals(['store-a', 'store-b']));
    });
  });

  group('alerts screen when signed in', () {
    testWidgets(
        'a grouped store alert opens the store, a reminder opens saved offers',
        (tester) async {
      final controller = _FakeAlertsController([
        _alert('a1',
            entityType: 'store',
            entityId: 'store-1',
            title: 'مقهى روق نشر 3 عروض جديدة'),
        _alert('a2',
            entityType: 'favorites', title: '3 من عروضك المحفوظة تنتهي غداً'),
      ]);
      final opened = <String>[];
      await tester.pumpWidget(MaterialApp(
        home: AlertsScreen(
          controller: controller,
          openStore: (_, id) async => opened.add('store:$id'),
          openFavorites: (_) => opened.add('favorites'),
          now: () => DateTime(2026, 12, 25, 12),
        ),
      ));
      await tester.pumpAndSettle();

      await tester.tap(find.text('مقهى روق نشر 3 عروض جديدة'));
      await tester.tap(find.text('3 من عروضك المحفوظة تنتهي غداً'));
      await tester.pumpAndSettle();

      expect(opened, ['store:store-1', 'favorites']);
      expect(controller.read, ['a1', 'a2']);
    });

    testWidgets('the settings sheet turns new-offer alerts off',
        (tester) async {
      final controller = _FakeAlertsController(const []);
      await tester
          .pumpWidget(MaterialApp(home: AlertsScreen(controller: controller)));
      await tester.pumpAndSettle();

      await tester.tap(find.byTooltip('إعدادات التنبيهات'));
      await tester.pumpAndSettle();
      expect(find.text('عروض جديدة من متاجري'), findsOneWidget);
      expect(find.textContaining('3 تنبيهات كحد أقصى'), findsOneWidget);

      await tester.tap(find.byKey(const ValueKey('alerts-new-offers-switch')));
      await tester.pumpAndSettle();

      expect(controller.saved, ['newOffers=false']);
      final toggle = tester.widget<SwitchListTile>(
        find.byKey(const ValueKey('alerts-new-offers-switch')),
      );
      expect(toggle.value, isFalse);
    });
  });

  group('follow sign-in hint', () {
    testWidgets('tells a signed-out person once that alerts need sign-in',
        (tester) async {
      FollowStoreButton.resetHintForTesting();
      final repository = FollowedStoresRepository(
        store: _MemoryFollowStore(),
        serverSync: (_, __) async {},
      );
      await tester.pumpWidget(MaterialApp(
        home: Scaffold(
          body: Column(children: [
            FollowStoreButton(
              store: _store('store-a'),
              repository: repository,
              isSignedIn: () => false,
            ),
            FollowStoreButton(
              store: _store('store-b'),
              repository: repository,
              isSignedIn: () => false,
            ),
          ]),
        ),
      ));
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const ValueKey('follow-store-store-a')));
      await tester.pump();
      expect(find.byKey(const ValueKey('follow-sign-in-hint')), findsOneWidget);

      ScaffoldMessenger.of(tester.element(find.byType(Scaffold)))
          .clearSnackBars();
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('follow-store-store-b')));
      await tester.pump();
      expect(find.byKey(const ValueKey('follow-sign-in-hint')), findsNothing);
    });

    testWidgets('says nothing to a signed-in person', (tester) async {
      FollowStoreButton.resetHintForTesting();
      await tester.pumpWidget(MaterialApp(
        home: Scaffold(
          body: FollowStoreButton(
            store: _store('store-a'),
            repository: FollowedStoresRepository(
              store: _MemoryFollowStore(),
              serverSync: (_, __) async {},
            ),
            isSignedIn: () => true,
          ),
        ),
      ));
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const ValueKey('follow-store-store-a')));
      await tester.pump();
      expect(find.byKey(const ValueKey('follow-sign-in-hint')), findsNothing);
    });
  });

  group('alerts screen', () {
    testWidgets('asks a signed-out person to sign in', (tester) async {
      final session = AuthSession.forTesting(
        api: UserAuthApiService(client: ApiClient()),
        store: _EmptyAuthStore(),
      );
      final controller = AlertsController(
        session: session,
        followedStores: FollowedStoresRepository(store: _MemoryFollowStore()),
      );

      await tester.pumpWidget(
        MaterialApp(home: AlertsScreen(controller: controller)),
      );
      await tester.pump();

      expect(find.text('سجّل الدخول لتصلك التنبيهات'), findsOneWidget);
      expect(find.text('تسجيل الدخول'), findsOneWidget);
    });
  });
}

UserAlert _alert(
  String id, {
  required String entityType,
  String? entityId,
  required String title,
}) =>
    UserAlert(
      id: id,
      type: UserAlert.newOfferFromFollowedStore,
      title: title,
      entityType: entityType,
      entityId: entityId,
      createdAt: DateTime(2026, 12, 25, 10),
      read: false,
    );

class _FakeAlertsController extends AlertsController {
  _FakeAlertsController(this._items)
      : super(
            followedStores:
                FollowedStoresRepository(store: _MemoryFollowStore()));

  final List<UserAlert> _items;
  final read = <String>[];
  final saved = <String>[];
  AlertSettings _settings =
      const AlertSettings(newOffers: true, offerEnding: true);

  @override
  bool get isSignedIn => true;

  @override
  List<UserAlert> get alerts => _items;

  @override
  Future<void> load() async {}

  @override
  Future<void> markRead(UserAlert alert) async => read.add(alert.id);

  @override
  Future<AlertSettings> loadSettings() async => _settings;

  @override
  Future<AlertSettings> updateSettings(
      {bool? newOffers, bool? offerEnding}) async {
    if (newOffers != null) saved.add('newOffers=$newOffers');
    if (offerEnding != null) saved.add('offerEnding=$offerEnding');
    _settings = AlertSettings(
      newOffers: newOffers ?? _settings.newOffers,
      offerEnding: offerEnding ?? _settings.offerEnding,
    );
    return _settings;
  }
}

MockStore _store(String id) => MockStore(
      id: id,
      name: 'متجر $id',
      category: 'مقاهي',
      area: 'حي الأندلس',
      branches: 1,
      hasActiveDeals: true,
    );

class _MemoryFollowStore implements FollowedStoresStore {
  String? value;

  @override
  Future<void> clearFollowedStores() async => value = null;

  @override
  Future<String?> readFollowedStores() async => value;

  @override
  Future<void> writeFollowedStores(String next) async => value = next;
}

class _EmptyAuthStore implements AuthTokenStore {
  @override
  Future<void> clear() async {}

  @override
  Future<StoredAuthSession?> read() async => null;

  @override
  Future<void> write(StoredAuthSession value) async {}
}
