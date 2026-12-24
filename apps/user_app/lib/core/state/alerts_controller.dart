import 'dart:async';

import 'package:flutter/widgets.dart';

import '../../features/auth/auth_session.dart';
import '../api/user_alerts_api_service.dart';
import 'followed_stores_repository.dart';

/// The signed-in person's alerts: new offers from stores they follow and
/// saved offers that end tomorrow. Keeps the unread count for the home bell.
class AlertsController extends ChangeNotifier with WidgetsBindingObserver {
  AlertsController({
    AuthSession? session,
    UserAlertsApiService Function()? api,
    FollowedStoresRepository? followedStores,
  })  : _session = session ?? AuthSession.instance,
        _api = api ?? UserAlertsApiService.new,
        _followedStores = followedStores ?? FollowedStoresRepository.instance;

  static final AlertsController instance = AlertsController();

  final AuthSession _session;
  final UserAlertsApiService Function() _api;
  final FollowedStoresRepository _followedStores;
  bool _started = false;
  bool _wasAuthenticated = false;
  int _unreadCount = 0;
  List<UserAlert> _alerts = const [];

  int get unreadCount => _unreadCount;
  List<UserAlert> get alerts => List.unmodifiable(_alerts);
  bool get isSignedIn => _session.isAuthenticated;

  void start() {
    if (_started) return;
    _started = true;
    WidgetsBinding.instance.addObserver(this);
    unawaited(_init());
  }

  Future<void> _init() async {
    try {
      // A saved sign-in coming back is not a new sign-in: only an explicit
      // sign-in later sends the phone's follows to the server.
      await _session.restore();
    } catch (_) {
      // Signed out; nothing to load.
    }
    _wasAuthenticated = _session.isAuthenticated;
    _session.addListener(_onSessionChanged);
    if (_wasAuthenticated) await refreshUnread();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) unawaited(refreshUnread());
  }

  void _onSessionChanged() {
    final authenticated = _session.isAuthenticated;
    if (authenticated && !_wasAuthenticated) {
      // Stores followed before signing in start sending alerts now.
      unawaited(_followedStores.syncAllToServer());
      unawaited(refreshUnread());
    } else if (!authenticated && _wasAuthenticated) {
      _unreadCount = 0;
      _alerts = const [];
      notifyListeners();
    }
    _wasAuthenticated = authenticated;
  }

  Future<void> refreshUnread() async {
    final token = await _token();
    if (token == null) return;
    final api = _api();
    try {
      _setUnread(await api.unreadCount(token));
    } catch (_) {
      // The bell keeps its last count when offline.
    } finally {
      api.close();
    }
  }

  /// Loads the latest alerts. Throws when the request fails so the screen can
  /// show a retry message.
  Future<void> load() async {
    final token = await _token();
    if (token == null) {
      _alerts = const [];
      _setUnread(0);
      return;
    }
    final api = _api();
    try {
      final page = await api.inbox(token);
      _alerts = page.alerts;
      _unreadCount = page.unreadCount;
      notifyListeners();
    } finally {
      api.close();
    }
  }

  Future<void> markRead(UserAlert alert) async {
    if (alert.read) return;
    _alerts = [
      for (final item in _alerts)
        item.id == alert.id ? item.copyWith(read: true) : item,
    ];
    _setUnread(_unreadCount > 0 ? _unreadCount - 1 : 0);
    final token = await _token();
    if (token == null) return;
    final api = _api();
    try {
      _setUnread(await api.markRead(token, alert.id));
    } catch (_) {
      // Shown as read on the phone; the server catches up next time.
    } finally {
      api.close();
    }
  }

  Future<void> markAllRead() async {
    _alerts = [for (final item in _alerts) item.copyWith(read: true)];
    _setUnread(0);
    final token = await _token();
    if (token == null) return;
    final api = _api();
    try {
      await api.markAllRead(token);
    } catch (_) {
      // Retried implicitly on the next refresh.
    } finally {
      api.close();
    }
  }

  /// Reads which alerts the person wants. Throws when offline.
  Future<AlertSettings> loadSettings() async {
    final token = await _token();
    if (token == null) {
      return const AlertSettings(newOffers: true, offerEnding: true);
    }
    final api = _api();
    try {
      return await api.settings(token);
    } finally {
      api.close();
    }
  }

  Future<AlertSettings> updateSettings({
    bool? newOffers,
    bool? offerEnding,
  }) async {
    final token = await _token();
    if (token == null) throw StateError('signed out');
    final api = _api();
    try {
      return await api.updateSettings(
        token,
        newOffers: newOffers,
        offerEnding: offerEnding,
      );
    } finally {
      api.close();
    }
  }

  void _setUnread(int value) {
    if (_unreadCount == value) {
      notifyListeners();
      return;
    }
    _unreadCount = value;
    notifyListeners();
  }

  Future<String?> _token() async {
    if (!_session.isAuthenticated) return null;
    final token = await _session.accessTokenForRequest();
    return token == null || token.isEmpty ? null : token;
  }

  @override
  void dispose() {
    _session.removeListener(_onSessionChanged);
    if (_started) WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }
}
