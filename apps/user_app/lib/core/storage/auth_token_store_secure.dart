import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import 'auth_token_store_base.dart';

AuthTokenStore createAuthTokenStore() => _SecureAuthTokenStore();

class _SecureAuthTokenStore implements AuthTokenStore {
  static const _storage = FlutterSecureStorage();
  static const _accessTokenKey = 'affario.user.accessToken';
  static const _refreshTokenKey = 'affario.user.refreshToken';
  static const _phoneKey = 'affario.user.phone';

  @override
  Future<void> clear() async {
    await Future.wait([
      _storage.delete(key: _accessTokenKey),
      _storage.delete(key: _refreshTokenKey),
      _storage.delete(key: _phoneKey),
    ]);
  }

  @override
  Future<StoredAuthSession?> read() async {
    final values = await Future.wait([
      _storage.read(key: _accessTokenKey),
      _storage.read(key: _refreshTokenKey),
      _storage.read(key: _phoneKey),
    ]);
    final accessToken = values[0];
    final refreshToken = values[1];
    if (accessToken == null ||
        accessToken.isEmpty ||
        refreshToken == null ||
        refreshToken.isEmpty) {
      return null;
    }
    return StoredAuthSession(
      accessToken: accessToken,
      refreshToken: refreshToken,
      phone: values[2],
    );
  }

  @override
  Future<void> write(StoredAuthSession session) async {
    final phone = session.phone;
    await Future.wait([
      _storage.write(key: _accessTokenKey, value: session.accessToken),
      _storage.write(key: _refreshTokenKey, value: session.refreshToken),
      if (phone == null || phone.isEmpty)
        _storage.delete(key: _phoneKey)
      else
        _storage.write(key: _phoneKey, value: phone),
    ]);
  }
}
