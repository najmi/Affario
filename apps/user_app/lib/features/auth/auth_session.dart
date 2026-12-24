import 'package:flutter/widgets.dart';

import '../../app/router/app_routes.dart';
import '../../core/api/api_client.dart';
import '../../core/api/user_auth_api_service.dart';
import '../../core/storage/auth_token_store.dart';

enum AuthStatus { unauthenticated, loading, authenticated, error }

class AuthSession extends ChangeNotifier {
  AuthSession._({
    UserAuthApiService? api,
    AuthTokenStore? store,
  })  : _api = api ?? UserAuthApiService(),
        _store = store ?? createAuthTokenStore();

  static final AuthSession instance = AuthSession._();

  @visibleForTesting
  factory AuthSession.forTesting({
    UserAuthApiService? api,
    AuthTokenStore? store,
  }) =>
      AuthSession._(api: api, store: store);

  final UserAuthApiService _api;
  final AuthTokenStore _store;

  AuthStatus _status = AuthStatus.unauthenticated;
  UserProfile? _user;
  String? _accessToken;
  String? _refreshToken;
  Future<bool>? _refreshInFlight;
  String? _knownPhone;
  String? _errorMessage;
  bool _restoreAttempted = false;

  AuthStatus get status => _status;
  UserProfile? get user => _user;
  String? get phone => _user?.phone ?? _knownPhone;
  String? get errorMessage => _errorMessage;
  bool get isAuthenticated => _status == AuthStatus.authenticated;
  bool get isLoading => _status == AuthStatus.loading;

  Future<String?> accessTokenForRequest() async {
    await restore();
    return _accessToken;
  }

  Future<bool> refreshForRequest() async {
    final refreshed = await _refreshTokens();
    if (refreshed) {
      await _loadMeWithRefreshFallback(silent: true);
    }
    return refreshed;
  }

  Future<void> restore() async {
    if (_restoreAttempted) {
      return;
    }
    _restoreAttempted = true;
    final stored = await _store.read();
    if (stored == null) {
      return;
    }
    _accessToken = stored.accessToken;
    _refreshToken = stored.refreshToken;
    _knownPhone = stored.phone;
    await _loadMeWithRefreshFallback(silent: true);
  }

  Future<void> completeLogin(AuthTokens tokens, {String? phone}) async {
    _setLoading();
    _accessToken = tokens.accessToken;
    _refreshToken = tokens.refreshToken;
    _knownPhone = phone;
    await _persist();
    await _loadMeWithRefreshFallback();
  }

  Future<void> logout() async {
    final accessToken = _accessToken;
    _setLoading();
    if (accessToken != null && accessToken.isNotEmpty) {
      try {
        await _api.logout(accessToken);
      } catch (_) {
        // Expired token or network failure should not trap the user in session.
      }
    }
    await clear();
  }

  /// Deletes the account on the server, then signs out on this device.
  /// Returns false and keeps the user signed in if the server refuses.
  Future<bool> deleteAccount() async {
    await restore();
    final accessToken = _accessToken;
    if (accessToken == null || accessToken.isEmpty) {
      return false;
    }
    try {
      await _api.deleteAccount(accessToken);
    } on ApiException catch (error) {
      if (error.statusCode != 401 || !await _refreshTokens()) {
        return false;
      }
      try {
        await _api.deleteAccount(_accessToken!);
      } catch (_) {
        return false;
      }
    } catch (_) {
      return false;
    }
    await clear();
    return true;
  }

  Future<void> clear() async {
    _accessToken = null;
    _refreshToken = null;
    _knownPhone = null;
    _user = null;
    _errorMessage = null;
    _status = AuthStatus.unauthenticated;
    await _store.clear();
    notifyListeners();
  }

  Future<bool> requireAuth(BuildContext context) async {
    if (isAuthenticated) {
      return true;
    }
    await Navigator.of(context).pushNamed(AppRoutes.login);
    return isAuthenticated;
  }

  Future<void> _loadMeWithRefreshFallback({bool silent = false}) async {
    final accessToken = _accessToken;
    if (accessToken == null || accessToken.isEmpty) {
      await clear();
      return;
    }
    if (!silent) {
      _setLoading();
    }
    try {
      final response = await _api.me(accessToken);
      _user = response.data;
      _knownPhone = _user?.phone ?? _knownPhone;
      _status = AuthStatus.authenticated;
      _errorMessage = null;
      await _persist();
      notifyListeners();
    } on ApiException catch (error) {
      if (error.statusCode == 401) {
        final refreshed = await _refreshTokens();
        if (refreshed) {
          await _loadMeWithRefreshFallback(silent: true);
          return;
        }
      }
      if (silent) {
        await clear();
      } else {
        _status = AuthStatus.error;
        _errorMessage = authErrorMessage(error);
        notifyListeners();
      }
    } catch (_) {
      if (silent) {
        await clear();
      } else {
        _status = AuthStatus.error;
        _errorMessage = authErrorMessage();
        notifyListeners();
      }
    }
  }

  /// The backend accepts each refresh token once, so screens that hit an
  /// expired token at the same time share a single refresh.
  Future<bool> _refreshTokens() {
    return _refreshInFlight ??= _requestRefresh().whenComplete(() {
      _refreshInFlight = null;
    });
  }

  Future<bool> _requestRefresh() async {
    final refreshToken = _refreshToken;
    if (refreshToken == null || refreshToken.isEmpty) {
      return false;
    }
    try {
      final response = await _api.refresh(refreshToken);
      _accessToken = response.data.accessToken;
      _refreshToken = response.data.refreshToken;
      await _persist();
      return true;
    } catch (_) {
      return false;
    }
  }

  Future<void> _persist() {
    final accessToken = _accessToken;
    final refreshToken = _refreshToken;
    if (accessToken == null || refreshToken == null) {
      return _store.clear();
    }
    return _store.write(
      StoredAuthSession(
        accessToken: accessToken,
        refreshToken: refreshToken,
        phone: _knownPhone,
      ),
    );
  }

  void _setLoading() {
    _status = AuthStatus.loading;
    _errorMessage = null;
    notifyListeners();
  }
}

String authErrorMessage([Object? error]) {
  if (error is ApiException) {
    if (error.code == 'NETWORK_ERROR' || error.code == 'TIMEOUT') {
      return '\u062a\u0639\u0630\u0631 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0628\u0627\u0644\u062e\u0627\u062f\u0645 \u062d\u0627\u0644\u064a\u0627\u064b';
    }
    if (error.statusCode == 429) {
      return '\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628\u0627\u062a \u0643\u062b\u064a\u0631\u0629. \u0627\u0646\u062a\u0638\u0631 \u0642\u0644\u064a\u0644\u0627\u064b \u0642\u0628\u0644 \u0637\u0644\u0628 \u0631\u0645\u0632 \u062c\u062f\u064a\u062f.';
    }
    if (error.statusCode == 400) {
      return '\u062a\u0623\u0643\u062f \u0645\u0646 \u0627\u0644\u0631\u0642\u0645 \u0623\u0648 \u0627\u0644\u0631\u0645\u0632 \u0648\u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649';
    }
    if (error.statusCode == 401) {
      return '\u0627\u0644\u0631\u0645\u0632 \u063a\u064a\u0631 \u0635\u062d\u064a\u062d \u0623\u0648 \u0627\u0646\u062a\u0647\u062a \u0635\u0644\u0627\u062d\u064a\u062a\u0647';
    }
  }
  return '\u062d\u062f\u062b \u062e\u0637\u0623 \u063a\u064a\u0631 \u0645\u062a\u0648\u0642\u0639. \u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649';
}
