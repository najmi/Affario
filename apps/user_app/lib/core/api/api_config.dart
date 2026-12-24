import 'package:flutter/foundation.dart';

class ApiConfig {
  const ApiConfig._();

  static const bool _isProductBuild = bool.fromEnvironment('dart.vm.product');

  static const String baseUrl = String.fromEnvironment(
    'AFFARIO_API_BASE_URL',
    defaultValue: _isProductBuild ? '' : 'http://localhost:3000',
  );

  static const String merchantPanelUrl = String.fromEnvironment(
    'AFFARIO_MERCHANT_PANEL_URL',
    defaultValue: 'http://localhost:3001',
  );

  /// Where "تواصل معنا" leads: a https://wa.me/…, mailto: or web link.
  /// Empty hides the menu item instead of showing a dead end.
  static const String supportUrl =
      String.fromEnvironment('AFFARIO_SUPPORT_URL');

  /// The terms and privacy policy page (also required by the app stores).
  /// Empty hides the menu item.
  static const String policiesUrl =
      String.fromEnvironment('AFFARIO_POLICIES_URL');

  /// A configured link the app may open, or null when unset or unsafe.
  static Uri? openableLink(String value) {
    final uri = Uri.tryParse(value.trim());
    if (uri == null || value.trim().isEmpty) return null;
    if (uri.scheme == 'mailto' && uri.path.contains('@')) return uri;
    if (uri.scheme == 'https' && uri.hasAuthority) return uri;
    return null;
  }

  static const Duration requestTimeout = Duration(seconds: 15);

  static String? releaseBaseUrlError(
    String value, {
    bool releaseMode = kReleaseMode,
  }) {
    if (!releaseMode) return null;

    final configured = value.trim();
    if (configured.isEmpty) {
      return 'Release builds require AFFARIO_API_BASE_URL.';
    }

    final uri = Uri.tryParse(configured);
    if (uri == null || !uri.hasAuthority || uri.scheme != 'https') {
      return 'Release AFFARIO_API_BASE_URL must be an absolute HTTPS URL.';
    }
    if (_isLocalHost(uri.host)) {
      return 'Release AFFARIO_API_BASE_URL must not target a local address.';
    }
    return null;
  }

  static bool _isLocalHost(String host) {
    final normalized = host.trim().toLowerCase();
    if (normalized == 'localhost' ||
        normalized.endsWith('.localhost') ||
        normalized == '::1' ||
        normalized == '0.0.0.0' ||
        normalized == '10.0.2.2' ||
        normalized.startsWith('127.') ||
        normalized.startsWith('10.') ||
        normalized.startsWith('192.168.')) {
      return true;
    }

    return RegExp(r'^172\.(1[6-9]|2[0-9]|3[0-1])\.').hasMatch(normalized);
  }
}
