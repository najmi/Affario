import 'package:affario_user_app/core/api/api_client.dart';
import 'package:affario_user_app/core/api/user_alerts_api_service.dart';
import 'package:affario_user_app/core/api/user_auth_api_service.dart';
import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/core/state/alerts_controller.dart';
import 'package:affario_user_app/core/state/followed_stores_repository.dart';
import 'package:affario_user_app/core/storage/auth_token_store_base.dart';
import 'package:affario_user_app/core/storage/followed_stores_store.dart';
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
