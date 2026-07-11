import 'auth_token_store_base.dart';

AuthTokenStore createAuthTokenStore() => _MemoryAuthTokenStore();

class _MemoryAuthTokenStore implements AuthTokenStore {
  static StoredAuthSession? _session;

  @override
  Future<void> clear() async {
    _session = null;
  }

  @override
  Future<StoredAuthSession?> read() async => _session;

  @override
  Future<void> write(StoredAuthSession session) async {
    _session = session;
  }
}
