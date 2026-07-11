import 'home_category_store_base.dart';
import 'home_category_store_stub.dart'
    if (dart.library.html) 'home_category_store_web.dart' as platform;

export 'home_category_store_base.dart';

HomeCategoryStore createHomeCategoryStore() =>
    platform.createHomeCategoryStore();
