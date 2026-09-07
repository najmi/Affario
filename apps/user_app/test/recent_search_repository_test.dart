import 'package:affario_user_app/core/state/recent_search_repository.dart';
import 'package:affario_user_app/core/storage/recent_search_store_base.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:affario_user_app/core/widgets/recent_search_chips.dart';

void main() {
  test('records, deduplicates, caps, and persists recent searches', () async {
    final store = _MemoryStore();
    final repository = RecentSearchRepository(store: store);

    await repository.record('قهوة');
    await repository.record('مطاعم');
    expect(repository.queries, ['مطاعم', 'قهوة']);

    await repository.record('  قهوة  ');
    expect(repository.queries, ['قهوة', 'مطاعم']);

    for (final query in ['أحذية', 'لاتيه', 'صيدلية', 'هدايا', 'مفروشات']) {
      await repository.record(query);
    }
    expect(repository.queries, hasLength(RecentSearchRepository.maxItems));
    expect(repository.queries, isNot(contains('مطاعم')));

    await repository.remove('قهوة');
    expect(repository.queries, isNot(contains('قهوة')));

    final recreated = RecentSearchRepository(store: store);
    await recreated.load();
    expect(recreated.queries, repository.queries);
  });

  test('does not retain blank or one-character queries', () async {
    final repository = RecentSearchRepository(store: _MemoryStore());
    await repository.record(' ');
    await repository.record('ق');
    expect(repository.queries, isEmpty);
  });

  test('keeps live-query fragments out until an explicit record occurs',
      () async {
    final repository = RecentSearchRepository(store: _MemoryStore());

    // Live search is intentionally separate from history. The screen only
    // calls record() for submit, replay, or an opened result.
    expect(repository.queries, isEmpty);

    await repository.record('كرة قدم');
    expect(repository.queries, ['كرة قدم']);

    await repository.record('  كرة   قدم ');
    expect(repository.queries, ['كرة قدم']);
  });

  testWidgets('chip remove does not execute its query', (tester) async {
    String? executed;
    String? removed;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: RecentSearchChips(
            queries: const ['لاتيه'],
            onQueryTap: (value) => executed = value,
            onRemove: (value) => removed = value,
          ),
        ),
      ),
    );

    await tester.tap(find.byKey(const ValueKey('recent-search-remove-لاتيه')));
    expect(removed, 'لاتيه');
    expect(executed, isNull);

    await tester.tap(find.text('لاتيه'));
    expect(executed, 'لاتيه');
  });
}

class _MemoryStore implements RecentSearchStore {
  String? value;

  @override
  Future<String?> readRecentSearches() async => value;

  @override
  Future<void> writeRecentSearches(String next) async {
    value = next;
  }
}
