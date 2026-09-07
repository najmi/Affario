import 'dart:async';

/// Allows exactly one non-blocking analytics event for one resolved details
/// screen instance. Failures are intentionally ignored so analytics cannot
/// affect browsing.
class DetailOpenReporter {
  var _recorded = false;

  void record(Future<void> Function() send) {
    if (_recorded) return;
    _recorded = true;
    unawaited(_sendSafely(send));
  }

  Future<void> _sendSafely(Future<void> Function() send) async {
    try {
      await send();
    } catch (_) {
      // Phase 1 deliberately has no analytics retry queue.
    }
  }
}
