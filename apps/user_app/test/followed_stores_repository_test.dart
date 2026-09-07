import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/core/state/followed_stores_repository.dart';
import 'package:affario_user_app/core/storage/followed_stores_store.dart';
import 'package:affario_user_app/core/widgets/follow_store_button.dart';
import 'package:affario_user_app/features/menu/followed_stores_screen.dart';

void main() {
  group('FollowedStoresRepository', () {
    test('follows a store and exposes its independent state', () async {
      final repository = FollowedStoresRepository(store: _MemoryStore());

      await repository.follow(_store('store-a'));

      expect(repository.isFollowed('store-a'), isTrue);
      expect(repository.followedStores.single.name, 'متجر الاختبار');
    });

    test('unfollow removes only the selected store', () async {
      final repository = FollowedStoresRepository(store: _MemoryStore());
      await repository.follow(_store('store-a'));

      await repository.unfollow('store-a');

      expect(repository.followedStores, isEmpty);
      expect(repository.isFollowed('store-a'), isFalse);
    });

    test('following the same store twice keeps one newest snapshot', () async {
      final repository = FollowedStoresRepository(store: _MemoryStore());
      await repository.follow(_store('store-a'));
      await repository.follow(_store('store-a', name: 'متجر محدث'));

      expect(repository.followedStores, hasLength(1));
      expect(repository.followedStores.single.name, 'متجر محدث');
    });

    test('persists followed stores through a recreated repository', () async {
      final store = _MemoryStore();
      final first = FollowedStoresRepository(store: store);
      await first.follow(_store('store-a'));

      final recreated = FollowedStoresRepository(store: store);
      await recreated.load();

      expect(recreated.isFollowed('store-a'), isTrue);
    });

    test('orders stores by newest follow action first', () async {
      final repository = FollowedStoresRepository(store: _MemoryStore());
      await repository.follow(_store('store-a'));
      await repository.follow(_store('store-b'));

      expect(repository.followedStores.map((store) => store.id), [
        'store-b',
        'store-a',
      ]);
    });
  });

  testWidgets('follow button updates from متابعة to a selected متابَع state immediately',
      (tester) async {
    final repository = FollowedStoresRepository(store: _MemoryStore());
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: FollowStoreButton(
            store: _store('store-a'),
            repository: repository,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('متابعة'), findsOneWidget);
    await tester.tap(find.byKey(const ValueKey('follow-store-store-a')));
    await tester.pumpAndSettle();
    expect(find.text('✓ متابَع'), findsOneWidget);
  });

  testWidgets('followed store opens the existing details path', (tester) async {
    final repository = FollowedStoresRepository(store: _MemoryStore());
    await repository.follow(_store('store-a'));
    String? openedStoreId;

    await tester.pumpWidget(
      MaterialApp(
        home: FollowedStoresScreen(
          repository: repository,
          storeDetailsBuilder: (store) {
            openedStoreId = store.id;
            return const Scaffold(body: Text('تفاصيل المتجر'));
          },
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('متجر الاختبار'));
    await tester.pumpAndSettle();

    expect(openedStoreId, 'store-a');
    expect(find.text('تفاصيل المتجر'), findsOneWidget);
  });
}

MockStore _store(String id, {String? name}) => MockStore(
      id: id,
      name: name ?? 'متجر الاختبار',
      category: 'مطاعم',
      area: 'طرابلس',
      branches: 1,
      hasActiveDeals: true,
      logoImageUrl: 'https://example.test/$id.webp',
    );

class _MemoryStore implements FollowedStoresStore {
  String? followedStores;

  @override
  Future<void> clearFollowedStores() async {
    followedStores = null;
  }

  @override
  Future<String?> readFollowedStores() async => followedStores;

  @override
  Future<void> writeFollowedStores(String value) async {
    followedStores = value;
  }
}
