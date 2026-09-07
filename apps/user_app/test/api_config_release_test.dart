import 'package:affario_user_app/core/api/api_config.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('release API configuration', () {
    test('requires an explicitly configured URL in release mode', () {
      expect(
        ApiConfig.releaseBaseUrlError('', releaseMode: true),
        'Release builds require AFFARIO_API_BASE_URL.',
      );
    });

    test('rejects non-HTTPS and local release URLs', () {
      for (final url in <String>[
        'http://api.affario.example',
        'http://localhost:3000',
        'https://127.0.0.1:3000',
        'https://10.0.2.2:3000',
        'https://192.168.0.3:3000',
      ]) {
        expect(ApiConfig.releaseBaseUrlError(url, releaseMode: true), isNotNull);
      }
    });

    test('accepts a public HTTPS release URL', () {
      expect(
        ApiConfig.releaseBaseUrlError(
          'https://api.example.com',
          releaseMode: true,
        ),
        isNull,
      );
    });

    test('keeps local development URLs available outside release mode', () {
      expect(
        ApiConfig.releaseBaseUrlError(
          'http://localhost:3000',
          releaseMode: false,
        ),
        isNull,
      );
    });
  });
}
