import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

class ExternalActionHelper {
  const ExternalActionHelper._();

  static Future<void> openPhone(
    BuildContext context, {
    required String? phone,
  }) async {
    final normalized = _cleanPhone(phone);
    if (normalized == null) {
      _showMessage(context, 'رقم الهاتف غير متوفر حالياً');
      return;
    }
    await _launch(
      context,
      Uri(scheme: 'tel', path: normalized),
      fallback: 'تعذر فتح الاتصال حالياً',
    );
  }

  static Future<void> openWhatsApp(
    BuildContext context, {
    required String? whatsapp,
    String? fallbackPhone,
    String? message,
  }) async {
    final normalized = _cleanWhatsAppNumber(whatsapp ?? fallbackPhone);
    if (normalized == null) {
      _showMessage(context, 'واتساب غير متوفر لهذا المتجر حالياً');
      return;
    }
    final uri = Uri.https('wa.me', '/$normalized', {
      if (message != null && message.trim().isNotEmpty) 'text': message.trim(),
    });
    await _launch(
      context,
      uri,
      fallback: 'تعذر فتح واتساب حالياً',
    );
  }

  static Future<void> openMap(
    BuildContext context, {
    required double? latitude,
    required double? longitude,
    required String? address,
    String missingMessage = 'موقع المتجر غير متوفر حالياً',
  }) async {
    final query =
        _mapQuery(latitude: latitude, longitude: longitude, address: address);
    if (query == null) {
      _showMessage(context, missingMessage);
      return;
    }
    await _launch(
      context,
      Uri.https(
          'www.google.com', '/maps/search/', {'api': '1', 'query': query}),
      fallback: 'تعذر فتح الخريطة حالياً',
    );
  }

  static bool hasMapDestination({
    required double? latitude,
    required double? longitude,
    required String? address,
  }) {
    return _mapQuery(
          latitude: latitude,
          longitude: longitude,
          address: address,
        ) !=
        null;
  }

  static bool hasNavigationDestination({
    required double? latitude,
    required double? longitude,
  }) {
    return latitude != null &&
        longitude != null &&
        latitude.isFinite &&
        longitude.isFinite &&
        latitude >= -90 &&
        latitude <= 90 &&
        longitude >= -180 &&
        longitude <= 180;
  }

  static bool hasWhatsAppDestination(String? whatsapp) =>
      _cleanWhatsAppNumber(whatsapp) != null;

  static Future<void> openNavigation(
    BuildContext context, {
    required double? latitude,
    required double? longitude,
    VoidCallback? onValidTap,
  }) async {
    if (!hasNavigationDestination(latitude: latitude, longitude: longitude)) {
      return;
    }
    onValidTap?.call();
    await _launch(
      context,
      Uri.https('www.google.com', '/maps/search/', {
        'api': '1',
        'query': '$latitude,$longitude',
      }),
      fallback: 'تعذر فتح تطبيق الخرائط.',
    );
  }

  static Future<void> openExternalUrl(
    BuildContext context, {
    required String url,
    String fallback = 'تعذر فتح الرابط حالياً',
  }) async {
    final uri = Uri.tryParse(url);
    if (uri == null) {
      _showMessage(context, fallback);
      return;
    }
    await _launch(context, uri, fallback: fallback);
  }

  static Future<void> _launch(
    BuildContext context,
    Uri uri, {
    required String fallback,
  }) async {
    final ok = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!ok && context.mounted) {
      _showMessage(context, fallback);
    }
  }

  static String? _mapQuery({
    required double? latitude,
    required double? longitude,
    required String? address,
  }) {
    if (latitude != null && longitude != null) return '$latitude,$longitude';
    final trimmed = address?.trim();
    if (trimmed == null || trimmed.isEmpty) return null;
    return trimmed;
  }

  static String? _cleanPhone(String? value) {
    final trimmed = value?.trim();
    if (trimmed == null || trimmed.isEmpty) return null;
    final keepPlus = trimmed.startsWith('+');
    final digits = trimmed.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.isEmpty) return null;
    return keepPlus ? '+$digits' : digits;
  }

  static String? _cleanWhatsAppNumber(String? value) {
    final phone = _cleanPhone(value);
    if (phone == null) return null;
    final digits = phone.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.isEmpty) return null;
    if (digits.startsWith('0') && digits.length >= 9) {
      return '218${digits.substring(1)}';
    }
    return digits;
  }

  static void _showMessage(BuildContext context, String message) {
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(message)));
  }
}
