import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import 'api_config.dart';

/// A random id made once per app launch and kept only in memory. The server
/// uses it for rate limits, because many people on Libyan mobile networks
/// share one internet address. It is never stored and identifies no one.
final String appSessionId = _randomUuid();

const _sessionHeaderName = 'X-Affario-Session';
final Map<String, String> _sessionHeader = {_sessionHeaderName: appSessionId};

String _randomUuid() {
  final random = Random.secure();
  final bytes = List<int>.generate(16, (_) => random.nextInt(256));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  final hex = bytes.map((b) => b.toRadixString(16).padLeft(2, '0')).join();
  return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-'
      '${hex.substring(16, 20)}-${hex.substring(20)}';
}

class ApiEnvelope<T> {
  const ApiEnvelope({required this.data, this.requestId});

  final T data;
  final String? requestId;
}

class ApiException implements Exception {
  const ApiException({
    required this.message,
    this.code,
    this.requestId,
    this.statusCode,
    this.details = const <String>[],
  });

  final String message;
  final String? code;
  final String? requestId;
  final int? statusCode;
  final List<String> details;

  @override
  String toString() => 'ApiException($statusCode, $code, $message)';
}

class ApiClient {
  ApiClient({
    http.Client? httpClient,
    String? baseUrl,
    this.timeout = ApiConfig.requestTimeout,
  })  : baseUrl = _validatedBaseUrl(baseUrl ?? ApiConfig.baseUrl),
        _httpClient = httpClient ?? http.Client();

  final http.Client _httpClient;
  final String baseUrl;
  final Duration timeout;

  Future<ApiEnvelope<T>> get<T>(
    String path, {
    Map<String, Object?> queryParameters = const <String, Object?>{},
    Map<String, String> headers = const <String, String>{},
    required T Function(Object? json) parser,
  }) async {
    final query = <String, String>{
      for (final entry in queryParameters.entries)
        if (entry.value != null && entry.value.toString().isNotEmpty)
          entry.key: entry.value.toString(),
    };
    final uri = Uri.parse(baseUrl).resolve(path).replace(
          queryParameters: query.isEmpty ? null : query,
        );

    try {
      final response = await _httpClient.get(
        uri,
        headers: {'Accept': 'application/json', ..._sessionHeader, ...headers},
      ).timeout(timeout);
      return _parseEnvelope(response, parser);
    } on TimeoutException {
      throw const ApiException(message: 'Request timed out', code: 'TIMEOUT');
    } on http.ClientException {
      throw const ApiException(
        message: 'Unable to reach the Affario API',
        code: 'NETWORK_ERROR',
      );
    } on FormatException {
      throw const ApiException(
        message: 'Invalid Affario API response',
        code: 'INVALID_RESPONSE',
      );
    }
  }

  Future<ApiEnvelope<T>> post<T>(
    String path, {
    Map<String, Object?> body = const <String, Object?>{},
    Map<String, String> headers = const <String, String>{},
    required T Function(Object? json) parser,
  }) async {
    final uri = Uri.parse(baseUrl).resolve(path);

    try {
      final response = await _httpClient
          .post(
            uri,
            headers: {
              'Accept': 'application/json',
              'Content-Type': 'application/json',
              ..._sessionHeader,
              ...headers,
            },
            body: jsonEncode(body),
          )
          .timeout(timeout);
      return _parseEnvelope(response, parser);
    } on TimeoutException {
      throw const ApiException(message: 'Request timed out', code: 'TIMEOUT');
    } on http.ClientException {
      throw const ApiException(
        message: 'Unable to reach the Affario API',
        code: 'NETWORK_ERROR',
      );
    } on FormatException {
      throw const ApiException(
        message: 'Invalid Affario API response',
        code: 'INVALID_RESPONSE',
      );
    }
  }

  Future<ApiEnvelope<T>> patch<T>(
    String path, {
    Map<String, Object?> body = const <String, Object?>{},
    Map<String, String> headers = const <String, String>{},
    required T Function(Object? json) parser,
  }) async {
    final uri = Uri.parse(baseUrl).resolve(path);

    try {
      final response = await _httpClient
          .patch(
            uri,
            headers: {
              'Accept': 'application/json',
              'Content-Type': 'application/json',
              ..._sessionHeader,
              ...headers,
            },
            body: jsonEncode(body),
          )
          .timeout(timeout);
      return _parseEnvelope(response, parser);
    } on TimeoutException {
      throw const ApiException(message: 'Request timed out', code: 'TIMEOUT');
    } on http.ClientException {
      throw const ApiException(
        message: 'Unable to reach the Affario API',
        code: 'NETWORK_ERROR',
      );
    } on FormatException {
      throw const ApiException(
        message: 'Invalid Affario API response',
        code: 'INVALID_RESPONSE',
      );
    }
  }

  Future<ApiEnvelope<T>> delete<T>(
    String path, {
    Map<String, String> headers = const <String, String>{},
    required T Function(Object? json) parser,
  }) async {
    final uri = Uri.parse(baseUrl).resolve(path);

    try {
      final response = await _httpClient.delete(
        uri,
        headers: {'Accept': 'application/json', ..._sessionHeader, ...headers},
      ).timeout(timeout);
      return _parseEnvelope(response, parser);
    } on TimeoutException {
      throw const ApiException(message: 'Request timed out', code: 'TIMEOUT');
    } on http.ClientException {
      throw const ApiException(
        message: 'Unable to reach the Affario API',
        code: 'NETWORK_ERROR',
      );
    } on FormatException {
      throw const ApiException(
        message: 'Invalid Affario API response',
        code: 'INVALID_RESPONSE',
      );
    }
  }

  ApiEnvelope<T> _parseEnvelope<T>(
    http.Response response,
    T Function(Object? json) parser,
  ) {
    final decoded = _decodeObject(utf8.decode(response.bodyBytes));
    final requestId = _string(decoded['requestId']);

    if (response.statusCode < 200 || response.statusCode >= 300) {
      final error = _asMap(decoded['error']);
      throw ApiException(
        message: _string(error['message']) ??
            _string(decoded['message']) ??
            'Request failed',
        code: _string(error['code']) ?? _string(decoded['code']),
        requestId: requestId,
        statusCode: response.statusCode,
        details: error['details'] is List
            ? (error['details'] as List)
                .whereType<String>()
                .toList(growable: false)
            : const <String>[],
      );
    }

    if (decoded['success'] != true || !decoded.containsKey('data')) {
      throw ApiException(
        message: 'Invalid Affario API response',
        requestId: requestId,
        statusCode: response.statusCode,
      );
    }

    return ApiEnvelope<T>(
      data: parser(decoded['data']),
      requestId: requestId,
    );
  }

  void close() => _httpClient.close();

  Map<String, Object?> _decodeObject(String body) {
    final decoded = jsonDecode(body);
    if (decoded is! Map) {
      throw const FormatException('Expected a JSON object');
    }
    return decoded.map((key, value) => MapEntry(key.toString(), value));
  }

  Map<String, Object?> _asMap(Object? value) {
    if (value is! Map) {
      return const <String, Object?>{};
    }
    return value.map((key, item) => MapEntry(key.toString(), item));
  }

  String? _string(Object? value) => value is String ? value : null;

  static String _normalizeBaseUrl(String value) {
    if (!kIsWeb &&
        defaultTargetPlatform == TargetPlatform.android &&
        value == 'http://localhost:3000') {
      return 'http://10.0.2.2:3000';
    }
    return value;
  }

  static String _validatedBaseUrl(String value) {
    final configurationError = ApiConfig.releaseBaseUrlError(value);
    if (configurationError != null) {
      throw StateError(configurationError);
    }
    return _normalizeBaseUrl(value);
  }
}
