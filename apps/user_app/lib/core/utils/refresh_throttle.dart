class RefreshThrottle {
  RefreshThrottle({this.cooldown = const Duration(seconds: 2)});

  final Duration cooldown;
  DateTime? _lastCompletedAt;
  Future<void>? _inFlight;

  Future<void> run(Future<void> Function() action) {
    final inFlight = _inFlight;
    if (inFlight != null) return inFlight;

    final lastCompletedAt = _lastCompletedAt;
    final now = DateTime.now();
    if (lastCompletedAt != null && now.difference(lastCompletedAt) < cooldown) {
      return Future<void>.value();
    }

    final future = action().whenComplete(() {
      _lastCompletedAt = DateTime.now();
      _inFlight = null;
    });
    _inFlight = future;
    return future;
  }
}
