import 'dart:async';

import 'package:affario_user_app/core/api/api_client.dart';
import 'package:affario_user_app/core/api/user_auth_api_service.dart';
import 'package:affario_user_app/core/storage/auth_token_store_base.dart';
import 'package:affario_user_app/features/auth/auth_session.dart';
import 'package:flutter_test/flutter_test.dart';

class _MemoryStore implements AuthTokenStore {
  StoredAuthSession? session = const StoredAuthSession(
    accessToken: 'access-1',
    refreshToken: 'refresh-1',
  );

  @override
  Future<void> clear() async => session = null;

  @override
  Future<StoredAuthSession?> read() async => session;

  @override
  Future<void> write(StoredAuthSession value) async => session = value;
}

/// me() and refresh() fail with whatever the test sets.
class _ScriptedApi extends UserAuthApiService {
  _ScriptedApi({this.meError, this.refreshError}) : super(client: ApiClient());

  Object? meError;
  Object? refreshError;
  int meCalls = 0;

  @override
  Future<ApiEnvelope<UserProfile>> me(String accessToken) async {
    meCalls += 1;
    final error = meError;
    if (error != null) throw error;
    return const ApiEnvelope(data: UserProfile(id: 'user-1'));
  }

  @override
  Future<ApiEnvelope<AuthTokens>> refresh(String refreshToken) async {
    final error = refreshError;
    if (error != null) throw error;
    return const ApiEnvelope(
      data: AuthTokens(accessToken: 'access-2', refreshToken: 'refresh-2'),
    );
  }
}

ApiException _status(int code) =>
    ApiException(message: 'x', statusCode: code);

void main() {
  test('opening the app with no network keeps the user signed in', () async {
    final store = _MemoryStore();
    final api = _ScriptedApi(meError: TimeoutException('no network'));
    final session = AuthSession.forTesting(api: api, store: store);

    await session.restore();

    expect(session.isAuthenticated, isTrue);
    expect(store.session?.refreshToken, 'refresh-1');
  });

  test('a server error (5xx) at launch keeps the user signed in', () async {
    final store = _MemoryStore();
    final session = AuthSession.forTesting(
      api: _ScriptedApi(meError: _status(503)),
      store: store,
    );

    await session.restore();

    expect(session.isAuthenticated, isTrue);
    expect(store.session, isNotNull);
  });

  test('expired token plus a dropped connection during refresh keeps the session',
      () async {
    final store = _MemoryStore();
    final session = AuthSession.forTesting(
      api: _ScriptedApi(
        meError: _status(401),
        refreshError: TimeoutException('weak network'),
      ),
      store: store,
    );

    await session.restore();

    expect(session.isAuthenticated, isTrue);
    expect(store.session?.refreshToken, 'refresh-1');
  });

  test('a refresh token the server rejects signs the user out', () async {
    final store = _MemoryStore();
    final session = AuthSession.forTesting(
      api: _ScriptedApi(meError: _status(401), refreshError: _status(401)),
      store: store,
    );

    await session.restore();

    expect(session.isAuthenticated, isFalse);
    expect(store.session, isNull);
  });

  test('a suspended or deleted account (403) signs the user out', () async {
    final store = _MemoryStore();
    final session = AuthSession.forTesting(
      api: _ScriptedApi(meError: _status(403)),
      store: store,
    );

    await session.restore();

    expect(session.isAuthenticated, isFalse);
    expect(store.session, isNull);
  });

  test('the profile loads again once the network is back', () async {
    final api = _ScriptedApi(meError: TimeoutException('offline'));
    final session =
        AuthSession.forTesting(api: api, store: _MemoryStore());
    await session.restore();
    expect(session.user, isNull);

    api.meError = null;
    await session.accessTokenForRequest();
    await Future<void>.delayed(Duration.zero);

    expect(session.user?.id, 'user-1');
    expect(session.isAuthenticated, isTrue);
  });
}
