import 'followed_stores_store_base.dart';
import 'followed_stores_store_stub.dart'
    if (dart.library.io) 'followed_stores_store_secure.dart'
    if (dart.library.html) 'followed_stores_store_web.dart' as platform;

export 'followed_stores_store_base.dart';

FollowedStoresStore createFollowedStoresStore() =>
    platform.createFollowedStoresStore();
