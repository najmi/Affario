import 'package:affario_user_app/core/api/api_config.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('menu links open only https and mailto addresses', () {
    expect(ApiConfig.openableLink(''), isNull);
    expect(ApiConfig.openableLink('http://example.ly/policies'), isNull);
    expect(ApiConfig.openableLink('javascript:alert(1)'), isNull);
    expect(ApiConfig.openableLink('mailto:'), isNull);
    expect(
      ApiConfig.openableLink('https://wa.me/218910000000').toString(),
      'https://wa.me/218910000000',
    );
    expect(
      ApiConfig.openableLink(' mailto:support@affario.example ').toString(),
      'mailto:support@affario.example',
    );
  });
}
