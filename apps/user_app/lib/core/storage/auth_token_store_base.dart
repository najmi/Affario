class StoredAuthSession {
  const StoredAuthSession({
    required this.accessToken,
    required this.refreshToken,
    this.phone,
  });

  final String accessToken;
  final String refreshToken;
  final String? phone;
}

abstract class AuthTokenStore {
  Future<StoredAuthSession?> read();

  Future<void> write(StoredAuthSession session);

  Future<void> clear();
}
