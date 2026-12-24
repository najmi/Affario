import 'api_client.dart';

class UserAuthApiService {
  UserAuthApiService({ApiClient? client}) : _client = client ?? ApiClient();

  final ApiClient _client;

  Future<ApiEnvelope<OtpRequestResult>> requestOtp({
    required String phone,
    String reason = 'profile',
    String preferredChannel = 'whatsapp',
  }) {
    return _client.post(
      '/user-auth/request-otp',
      body: {
        'phone': phone,
        'reason': reason,
        'preferredChannel': preferredChannel,
      },
      parser: OtpRequestResult.fromJson,
    );
  }

  Future<ApiEnvelope<AuthTokens>> verifyOtp({
    required String phone,
    required String code,
  }) {
    return _client.post(
      '/user-auth/verify-otp',
      body: {'phone': phone, 'code': code},
      parser: AuthTokens.fromJson,
    );
  }

  Future<ApiEnvelope<AuthTokens>> refresh(String refreshToken) {
    return _client.post(
      '/user-auth/refresh',
      body: {'refreshToken': refreshToken},
      parser: AuthTokens.fromJson,
    );
  }

  Future<ApiEnvelope<Map<String, Object?>>> logout(String accessToken) {
    return _client.post(
      '/user-auth/logout',
      headers: _authHeaders(accessToken),
      parser: _map,
    );
  }

  /// Permanently deletes the signed-in account and its personal data.
  Future<ApiEnvelope<Map<String, Object?>>> deleteAccount(String accessToken) {
    return _client.delete(
      '/users/me',
      headers: _authHeaders(accessToken),
      parser: _map,
    );
  }

  Future<ApiEnvelope<UserProfile>> me(String accessToken) {
    return _client.get(
      '/user-auth/me',
      headers: _authHeaders(accessToken),
      parser: UserProfile.fromJson,
    );
  }

  void close() => _client.close();

  Map<String, String> _authHeaders(String accessToken) => {
        'Authorization': 'Bearer $accessToken',
      };
}

class OtpRequestResult {
  const OtpRequestResult({
    required this.challengeId,
    required this.expiresInSeconds,
    this.developmentOtp,
    this.channel,
    this.reason,
    this.providerStatus,
  });

  final String challengeId;
  final int expiresInSeconds;
  final String? developmentOtp;
  final String? channel;
  final String? reason;
  final String? providerStatus;

  static OtpRequestResult fromJson(Object? json) {
    final map = _map(json);
    return OtpRequestResult(
      challengeId: _string(map['challengeId']) ?? '',
      expiresInSeconds: _int(map['expiresInSeconds']) ?? 0,
      developmentOtp: _string(map['developmentOtp']),
      channel: _string(map['channel']),
      reason: _string(map['reason']),
      providerStatus: _string(map['providerStatus']),
    );
  }
}

class AuthTokens {
  const AuthTokens({
    required this.accessToken,
    required this.refreshToken,
  });

  final String accessToken;
  final String refreshToken;

  static AuthTokens fromJson(Object? json) {
    final map = _map(json);
    return AuthTokens(
      accessToken: _string(map['accessToken']) ?? '',
      refreshToken: _string(map['refreshToken']) ?? '',
    );
  }
}

class UserProfile {
  const UserProfile({
    required this.id,
    this.phone,
    this.name,
    this.preferredCityId,
    this.areaId,
    this.phoneVerifiedAt,
  });

  final String id;
  final String? phone;
  final String? name;
  final String? preferredCityId;
  final String? areaId;
  final String? phoneVerifiedAt;

  static UserProfile fromJson(Object? json) {
    final map = _map(json);
    return UserProfile(
      id: _string(map['id']) ?? '',
      phone: _string(map['phone']),
      name: _string(map['name']),
      preferredCityId: _string(map['preferredCityId']),
      areaId: _string(map['areaId']),
      phoneVerifiedAt: _string(map['phoneVerifiedAt']),
    );
  }
}

Map<String, Object?> _map(Object? value) {
  if (value is! Map) {
    return const <String, Object?>{};
  }
  return value.map((key, item) => MapEntry(key.toString(), item));
}

String? _string(Object? value) => value is String ? value : null;

int? _int(Object? value) {
  if (value is int) {
    return value;
  }
  if (value is num) {
    return value.toInt();
  }
  if (value is String) {
    return int.tryParse(value);
  }
  return null;
}
