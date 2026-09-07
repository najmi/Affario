import 'recently_viewed_store_base.dart';
import 'recently_viewed_store_stub.dart'
    if (dart.library.io) 'recently_viewed_store_secure.dart'
    if (dart.library.html) 'recently_viewed_store_web.dart' as platform;

export 'recently_viewed_store_base.dart';

RecentlyViewedStore createRecentlyViewedStore() =>
    platform.createRecentlyViewedStore();
