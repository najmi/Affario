import 'api_config.dart';

class ImageUrlHelper {
  const ImageUrlHelper._();

  static String? resolve(
    String? imageUrl, {
    String baseUrl = ApiConfig.baseUrl,
  }) {
    final value = imageUrl?.trim();
    if (value == null || value.isEmpty) {
      return null;
    }

    final uri = Uri.tryParse(value);
    if (uri != null && (uri.scheme == 'http' || uri.scheme == 'https')) {
      return value;
    }

    if (value.startsWith('/')) {
      final baseUri = Uri.tryParse(baseUrl);
      return baseUri?.resolve(value).toString();
    }

    if (value.contains('\\') ||
        value.startsWith('file:') ||
        value.contains('..')) {
      return null;
    }

    final baseUri = Uri.tryParse(baseUrl);
    return baseUri?.resolve('/$value').toString();
  }
}
