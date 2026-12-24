import 'dart:async';

import 'package:affario_user_app/core/api/api_client.dart';
import 'package:affario_user_app/core/api/user_auth_api_service.dart';
import 'package:affario_user_app/core/storage/auth_token_store_base.dart';
import 'package:affario_user_app/features/auth/auth_session.dart';
import 'package:flutter_test/flutter_test.dart';

class _MemoryStore implements AuthTokenStore {
  StoredAuthSession? session;

  @override
  Future<void> clear() async => session = null;

  @override
  Future<StoredAuthSession?> read() async => session;

  @override
  Future<void> write(StoredAuthSession value) async => session = value;
}

class _FakeAuthApi extends UserAuthApiService {
  _FakeAuthApi() : super(client: ApiClient());

  int refreshCalls = 0;
  final gate = Completer<void>();

  @override
  Future<ApiEnvelope<AuthTokens>> refresh(String refreshToken) async {
    refreshCalls += 1;
    await gate.future;
    return const ApiEnvelope(
      data: AuthTokens(accessToken: 'access-2', refreshToken: 'refresh-2'),
    );
  }

  @override
  Future<ApiEnvelope<UserProfile>> me(String accessToken) async {
    return const ApiEnvelope(data: UserProfile(id: 'user-1'));
  }
}

void main() {
  test('screens refreshing at the same time share one refresh call', () async {
    final store = _MemoryStore()
      ..session = const StoredAuthSession(
        accessToken: 'access-1',
        refreshToken: 'refresh-1',
      );
    final api = _FakeAuthApi();
    final session = AuthSession.forTesting(api: api, store: store);
    await session.restore();

    final results = <Future<bool>>[
      session.refreshForRequest(),
      session.refreshForRequest(),
      session.refreshForRequest(),
    ];
    api.gate.complete();

    expect(await Future.wait(results), [true, true, true]);
    expect(api.refreshCalls, 1);
    expect(store.session?.refreshToken, 'refresh-2');

    // A later refresh starts a new call rather than reusing the finished one.
    await session.refreshForRequest();
    expect(api.refreshCalls, 2);
  });
}
