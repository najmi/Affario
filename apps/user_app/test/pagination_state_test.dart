import 'package:affario_user_app/core/search/pagination_state.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('appends unique IDs and stops at the total', () {
    final state = PaginationState<String>(idOf: (item) => item);
    final generation = state.reset();
    expect(state.begin(requestGeneration: generation, initial: true), isTrue);
    state.complete(
        requestGeneration: generation,
        responsePage: 1,
        responseTotal: 3,
        responseItems: ['a', 'b']);
    expect(state.hasMore, isTrue);
    expect(state.begin(requestGeneration: generation, initial: false), isTrue);
    state.complete(
        requestGeneration: generation,
        responsePage: 2,
        responseTotal: 3,
        responseItems: ['b', 'c']);
    expect(state.items, ['a', 'b', 'c']);
    expect(state.hasMore, isFalse);
  });

  test('ignores stale responses and retains items after next-page failure', () {
    final state = PaginationState<String>(idOf: (item) => item);
    final oldGeneration = state.reset();
    final generation = state.reset();
    state.complete(
        requestGeneration: oldGeneration,
        responsePage: 1,
        responseTotal: 1,
        responseItems: ['old']);
    expect(state.items, isEmpty);
    state.complete(
        requestGeneration: generation,
        responsePage: 1,
        responseTotal: 2,
        responseItems: ['a']);
    expect(state.begin(requestGeneration: generation, initial: false), isTrue);
    state.fail(requestGeneration: generation, error: StateError('network'));
    expect(state.items, ['a']);
    expect(state.nextPageError, isA<StateError>());
  });

  test('retries a failed next page without replacing or duplicating items', () {
    final state = PaginationState<String>(idOf: (item) => item);
    final generation = state.reset();
    state.complete(
      requestGeneration: generation,
      responsePage: 1,
      responseTotal: 3,
      responseItems: ['a', 'b'],
    );
    expect(state.begin(requestGeneration: generation, initial: false), isTrue);
    state.fail(requestGeneration: generation, error: StateError('network'));
    expect(state.items, ['a', 'b']);
    expect(state.nextPageError, isA<StateError>());

    expect(state.begin(requestGeneration: generation, initial: false), isTrue);
    state.complete(
      requestGeneration: generation,
      responsePage: 2,
      responseTotal: 3,
      responseItems: ['b', 'c'],
    );
    expect(state.items, ['a', 'b', 'c']);
    expect(state.nextPageError, isNull);
    expect(state.page, 2);
  });

  test('a fresh first page replaces existing items and retains backend total',
      () {
    final state = PaginationState<String>(idOf: (item) => item);
    final generation = state.reset();
    state.complete(
      requestGeneration: generation,
      responsePage: 1,
      responseTotal: 68,
      responseItems: ['a', 'b'],
    );
    state.complete(
      requestGeneration: generation,
      responsePage: 1,
      responseTotal: 21,
      responseItems: ['c'],
    );
    expect(state.items, ['c']);
    expect(state.total, 21);
  });

  test('refresh retains valid items until the current first page resolves', () {
    final state = PaginationState<String>(idOf: (item) => item);
    var generation = state.reset();
    state.complete(
      requestGeneration: generation,
      responsePage: 1,
      responseTotal: 2,
      responseItems: ['a', 'b'],
    );

    generation = state.reset(retainItems: true);
    expect(state.items, ['a', 'b']);
    expect(state.begin(requestGeneration: generation, initial: true), isTrue);
    state.fail(requestGeneration: generation, error: StateError('network'));
    expect(state.items, ['a', 'b']);
    expect(state.isInitialLoading, isFalse);

    generation = state.reset(retainItems: true);
    state.complete(
      requestGeneration: generation,
      responsePage: 1,
      responseTotal: 1,
      responseItems: ['c'],
    );
    expect(state.items, ['c']);
  });
}
