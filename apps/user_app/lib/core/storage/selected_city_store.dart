import 'selected_city_store_base.dart';
import 'selected_city_store_stub.dart'
    if (dart.library.io) 'selected_city_store_secure.dart'
    if (dart.library.html) 'selected_city_store_web.dart' as platform;

export 'selected_city_store_base.dart';

SelectedCityStore createSelectedCityStore() =>
    platform.createSelectedCityStore();
