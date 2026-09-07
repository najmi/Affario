import 'package:affario_user_app/features/home/home_screen.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('partitionHomeOffers', () {
    final cases = <({List<int> source, List<int> hero, List<int> main})>[
      (source: [], hero: [], main: []),
      (source: [1], hero: [1], main: [1]),
      (source: [1, 2], hero: [1, 2], main: [1, 2]),
      (source: [1, 2, 3], hero: [1, 2, 3], main: [1, 2, 3]),
      (source: [1, 2, 3, 4], hero: [1, 2, 3], main: [4, 1, 2, 3]),
      (source: [1, 2, 3, 4, 5], hero: [1, 2, 3], main: [4, 5, 1, 2]),
      (source: [1, 2, 3, 4, 5, 6], hero: [1, 2, 3], main: [4, 5, 6, 1]),
      (source: [1, 2, 3, 4, 5, 6, 7], hero: [1, 2, 3], main: [4, 5, 6, 7]),
      (
        source: [1, 2, 3, 4, 5, 6, 7, 8],
        hero: [1, 2, 3],
        main: [4, 5, 6, 7],
      ),
    ];

    for (final testCase in cases) {
      test('partitions ${testCase.source.length} offers deterministically', () {
        final result = partitionHomeOffers(testCase.source);

        expect(result.hero, testCase.hero);
        expect(result.main, testCase.main);
        expect(result.hero.length, lessThanOrEqualTo(3));
        expect(result.main.length, lessThanOrEqualTo(4));
        expect(result.hero.every(testCase.source.contains), isTrue);
        expect(result.main.every(testCase.source.contains), isTrue);
        expect(result.main.toSet().length, result.main.length);
      });
    }

    test('does not overlap Hero and Main when seven offers are available', () {
      final result = partitionHomeOffers([1, 2, 3, 4, 5, 6, 7]);

      expect(result.main.toSet().intersection(result.hero.toSet()), isEmpty);
    });

    test(
        'uses the explicit server-sorted Main collection without Hero exclusion',
        () {
      expect(
        mainHomeOfferPreview(
          main: [3, 1, 3, 4, 2, 5],
        ),
        [3, 1, 4, 2],
      );
    });

    test('keeps the Hero source independent while limiting sorted Main to four',
        () {
      final discovery = [1, 2, 3];
      final main = mainHomeOfferPreview(
        main: [3, 6, 5, 4, 2, 1],
      );

      expect(partitionHomeOffers(discovery).hero, [1, 2, 3]);
      expect(main, [3, 6, 5, 4]);
      expect(main.toSet().length, main.length);
    });

    test('uses highest-discount server order for Main without changing Hero',
        () {
      const discovery = ['A', 'B', 'C'];

      expect(partitionHomeOffers(discovery).hero, ['A', 'B', 'C']);
      expect(
        mainHomeOfferPreview(
          main: const ['C', 'A', 'B'],
        ),
        ['C', 'A', 'B'],
      );
    });

    test('uses ending-soon server order for Main without changing Hero', () {
      const discovery = ['A', 'B', 'C'];

      expect(partitionHomeOffers(discovery).hero, ['A', 'B', 'C']);
      expect(
        mainHomeOfferPreview(
          main: const ['B', 'C', 'A'],
        ),
        ['B', 'C', 'A'],
      );
    });

    test('retains current Default Main until a requested sort commits', () {
      final retainedMain = mainHomeOfferPreview(
        main: const ['A', 'B', 'C', 'D', 'E'],
      );
      final committedHighestDiscount = mainHomeOfferPreview(
        main: const ['C', 'A', 'B'],
      );

      expect(retainedMain, ['A', 'B', 'C', 'D']);
      expect(committedHighestDiscount, ['C', 'A', 'B']);
    });

    test('default Main ignores a stale committed explicit-sort marker', () {
      expect(
        shouldUseCommittedMainSort(
          requestedSort: 'latest',
          committedSort: 'highest_discount',
        ),
        isFalse,
      );
      expect(
        shouldUseCommittedMainSort(
          requestedSort: 'ending_soon',
          committedSort: 'highest_discount',
        ),
        isTrue,
      );
    });

    test(
        'uses current Default offers in server order without Hero partitioning',
        () {
      expect(
        mainHomeOfferPreview(
          main: [1, 2, 3, 4, 5],
        ),
        [1, 2, 3, 4],
      );
    });

    test('Default Main is non-empty even when Hero partition has no Main items',
        () {
      expect(partitionHomeOffers(const <int>[7, 6, 5]).main, [7, 6, 5]);
      expect(
        mainHomeOfferPreview(
          main: const [7, 6, 5],
        ),
        [7, 6, 5],
      );
    });

    test('uses the provided offer identity to remove duplicate Main records',
        () {
      final preview = mainHomeOfferPreview(
        main: const [
          (id: 'a', order: 3),
          (id: 'a', order: 4),
          (id: 'b', order: 5),
        ],
        identity: (offer) => offer.id,
      );

      expect(preview.map((offer) => offer.id), ['a', 'b']);
    });

    test(
        'shows View All only when the truthful offers total exceeds the Main preview',
        () {
      expect(shouldShowHomePreviewViewAll(total: 3, rendered: 3), isFalse);
      expect(shouldShowHomePreviewViewAll(total: 4, rendered: 4), isFalse);
      expect(shouldShowHomePreviewViewAll(total: 6, rendered: 4), isTrue);
    });

    test(
        'shows Store View All only when the truthful total exceeds the rendered strip',
        () {
      expect(shouldShowHomePreviewViewAll(total: 5, rendered: 5), isFalse);
      expect(shouldShowHomePreviewViewAll(total: 26, rendered: 6), isTrue);
      expect(shouldShowHomePreviewViewAll(total: null, rendered: 6), isFalse);
    });
  });
}
