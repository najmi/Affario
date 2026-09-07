import 'package:flutter_test/flutter_test.dart';

import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/core/state/recently_viewed_repository.dart';
import 'package:affario_user_app/core/storage/recently_viewed_store.dart';

void main() {
  group('RecentlyViewedRepository', () {
    test('adds offers and stores in newest-first combined order', () async {
      final repository = RecentlyViewedRepository(store: _MemoryStore());

      await repository.recordOffer(_offer('offer-a'));
      await repository.recordStore(_store('store-b'));

      expect(repository.items.map((item) => item.identity), [
        'store:store-b',
        'offer:offer-a',
      ]);
    });

    test('deduplicates the same type and bumps it to newest', () async {
      final repository = RecentlyViewedRepository(store: _MemoryStore());

      await repository.recordOffer(_offer('offer-a'));
      await repository.recordStore(_store('store-b'));
      await repository.recordOffer(_offer('offer-a', title: 'عنوان محدث'));

      expect(repository.items.map((item) => item.identity), [
        'offer:offer-a',
        'store:store-b',
      ]);
      expect(repository.items.first.title, 'عنوان محدث');
    });

    test('keeps the newest 20 items only', () async {
      final repository = RecentlyViewedRepository(store: _MemoryStore());

      for (var index = 0;
          index < RecentlyViewedRepository.maxItems + 1;
          index++) {
        await repository.recordOffer(_offer('offer-$index'));
      }

      expect(repository.items, hasLength(RecentlyViewedRepository.maxItems));
      expect(repository.items.first.id, 'offer-20');
      expect(repository.items.last.id, 'offer-1');
    });

    test('persists compact history through a recreated repository', () async {
      final store = _MemoryStore();
      final first = RecentlyViewedRepository(store: store);
      await first.recordOffer(_offer('offer-a'));

      final recreated = RecentlyViewedRepository(store: store);
      await recreated.load();

      expect(recreated.items.single.identity, 'offer:offer-a');
      expect(recreated.items.single.secondaryLabel, 'متجر الاختبار');
    });

    test('clear affects only recently viewed history', () async {
      final store = _MemoryStore();
      final repository = RecentlyViewedRepository(store: store);
      await repository.recordStore(_store('store-a'));

      await repository.clear();

      expect(repository.items, isEmpty);
      expect(store.history, isNull);
    });
  });
}

MockDeal _offer(String id, {String? title}) => MockDeal(
      id: id,
      title: title ?? 'عرض الاختبار',
      storeName: 'متجر الاختبار',
      category: 'مطاعم',
      area: 'طرابلس',
      discountLabel: '20%',
      endsIn: 'ينتهي قريباً',
      availabilityNote: 'متاح',
      imageUrl: 'https://example.test/$id.webp',
    );

MockStore _store(String id) => MockStore(
      id: id,
      name: 'متجر الاختبار',
      category: 'مطاعم',
      area: 'طرابلس',
      branches: 1,
      hasActiveDeals: true,
      logoImageUrl: 'https://example.test/$id.webp',
    );

class _MemoryStore implements RecentlyViewedStore {
  String? history;

  @override
  Future<void> clearHistory() async {
    history = null;
  }

  @override
  Future<String?> readHistory() async => history;

  @override
  Future<void> writeHistory(String value) async {
    history = value;
  }
}
