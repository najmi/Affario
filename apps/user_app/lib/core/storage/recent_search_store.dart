import 'recent_search_store_base.dart';
import 'recent_search_store_stub.dart'
    if (dart.library.io) 'recent_search_store_secure.dart'
    if (dart.library.html) 'recent_search_store_web.dart' as platform;

export 'recent_search_store_base.dart';

RecentSearchStore createRecentSearchStore() => platform.createRecentSearchStore();
