import 'auth_token_store_base.dart';
import 'auth_token_store_stub.dart'
    if (dart.library.io) 'auth_token_store_secure.dart'
    if (dart.library.html) 'auth_token_store_web.dart' as platform;

export 'auth_token_store_base.dart';

AuthTokenStore createAuthTokenStore() => platform.createAuthTokenStore();
