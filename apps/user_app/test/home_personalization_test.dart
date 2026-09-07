import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/core/state/followed_stores_repository.dart';
import 'package:affario_user_app/core/state/recently_viewed_repository.dart';
import 'package:affario_user_app/features/home/home_screen.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('does not create a personalized section without local data', () {
    expect(
      personalizedHomeContent(
        offers: const [],
        followedStores: const [],
        recentlyViewed: const [],
      ),
      isNull,
    );
  });

  test('followed store offers take priority when loaded Home data supports it',
      () {
    final content = personalizedHomeContent(
      offers: [_offer(storeId: 'followed')],
      followedStores: [_followed('followed')],
      recentlyViewed: [_recent()],
    );

    expect(content!.kind, PersonalizedHomeSectionKind.followedOffers);
    expect(content.offers.single.id, 'offer-1');
  });

  test('recently viewed is used when followed stores have no loaded offers',
      () {
    final content = personalizedHomeContent(
      offers: [_offer(storeId: 'other')],
      followedStores: [_followed('followed')],
      recentlyViewed: [_recent()],
    );

    expect(content!.kind, PersonalizedHomeSectionKind.recentlyViewed);
    expect(content.recentlyViewed.single.id, 'recent-1');
  });

  test('personalized content exposes only one bounded section', () {
    final content = personalizedHomeContent(
      offers: List.generate(5, (_) => _offer(storeId: 'followed')),
      followedStores: [_followed('followed')],
      recentlyViewed: List.generate(5, (_) => _recent()),
    );

    expect(content!.kind, PersonalizedHomeSectionKind.followedOffers);
    expect(content.offers, hasLength(3));
    expect(content.recentlyViewed, isEmpty);
  });
}

MockDeal _offer({required String storeId}) => MockDeal(
      id: 'offer-1',
      title: 'عرض',
      storeName: 'متجر',
      category: 'مطاعم',
      area: 'طرابلس',
      discountLabel: '20%',
      endsIn: 'ينتهي لاحقاً',
      availabilityNote: 'متاح',
      storeId: storeId,
    );

FollowedStore _followed(String id) => FollowedStore(
      id: id,
      name: 'متجر',
      imageUrl: null,
      category: 'مطاعم',
      followedAt: DateTime(2026),
    );

RecentlyViewedItem _recent() => RecentlyViewedItem(
      type: RecentlyViewedType.offer,
      id: 'recent-1',
      title: 'عرض شوهد',
      imageUrl: null,
      secondaryLabel: 'متجر',
      viewedAt: DateTime(2026),
    );
