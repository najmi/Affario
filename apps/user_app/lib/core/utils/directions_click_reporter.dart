import 'dart:async';

import '../api/public_api_service.dart';

/// Sends a single, non-blocking event for one valid Directions tap. Failures
/// are intentionally ignored: opening Maps always has priority.
class DirectionsClickReporter {
  const DirectionsClickReporter._();

  static void recordOffer(String offerId) {
    unawaited(_send((api) => api.recordOfferDirectionsClick(offerId)));
  }

  static void recordStore(String storeId) {
    unawaited(_send((api) => api.recordStoreDirectionsClick(storeId)));
  }

  static Future<void> _send(
    Future<void> Function(PublicApiService api) send,
  ) async {
    final api = PublicApiService();
    try {
      await send(api);
    } catch (_) {
      // Analytics must not affect the Directions action.
    } finally {
      api.close();
    }
  }
}
