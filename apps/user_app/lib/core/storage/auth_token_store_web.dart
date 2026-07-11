import 'dart:html' as html;

import 'auth_token_store_base.dart';

AuthTokenStore createAuthTokenStore() => _WebAuthTokenStore();

class _WebAuthTokenStore implements AuthTokenStore {
  static const _accessTokenKey = 'affario.user.accessToken';
  static const _refreshTokenKey = 'affario.user.refreshToken';
  static const _phoneKey = 'affario.user.phone';

  @override
  Future<void> clear() async {
    html.window.localStorage.remove(_accessTokenKey);
    html.window.localStorage.remove(_refreshTokenKey);
    html.window.localStorage.remove(_phoneKey);
  }

  @override
  Future<StoredAuthSession?> read() async {
    final accessToken = html.window.localStorage[_accessTokenKey];
    final refreshToken = html.window.localStorage[_refreshTokenKey];
    if (accessToken == null ||
        accessToken.isEmpty ||
        refreshToken == null ||
        refreshToken.isEmpty) {
      return null;
    }
    return StoredAuthSession(
      accessToken: accessToken,
      refreshToken: refreshToken,
      phone: html.window.localStorage[_phoneKey],
    );
  }

  @override
  Future<void> write(StoredAuthSession session) async {
    html.window.localStorage[_accessTokenKey] = session.accessToken;
    html.window.localStorage[_refreshTokenKey] = session.refreshToken;
    final phone = session.phone;
    if (phone == null || phone.isEmpty) {
      html.window.localStorage.remove(_phoneKey);
    } else {
      html.window.localStorage[_phoneKey] = phone;
    }
  }
}
