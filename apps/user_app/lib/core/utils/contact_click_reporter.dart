import 'dart:async';

import '../api/public_api_service.dart';

/// Counts WhatsApp and share taps so merchants can see them in their report.
/// Failures are ignored: analytics must never block the action itself.
class ContactClickReporter {
  const ContactClickReporter._();

  static const whatsapp = 'WHATSAPP';
  static const share = 'SHARE';

  static void recordOffer(String offerId, String channel) {
    if (!_isUuid(offerId)) return;
    unawaited(_send((api) => api.recordOfferContactClick(offerId, channel)));
  }

  static void recordStore(String storeId, String channel) {
    if (!_isUuid(storeId)) return;
    unawaited(_send((api) => api.recordStoreContactClick(storeId, channel)));
  }

  // Mock and preview items have non-UUID ids that the server would refuse.
  static bool _isUuid(String value) => RegExp(
        r'^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$',
      ).hasMatch(value);

  static Future<void> _send(
    Future<void> Function(PublicApiService api) send,
  ) async {
    final api = PublicApiService();
    try {
      await send(api);
    } catch (_) {
      // Analytics must not affect WhatsApp or sharing.
    } finally {
      api.close();
    }
  }
}
