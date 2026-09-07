String? formatDistanceKm(double? distanceKm, {bool compact = false}) {
  if (distanceKm == null || !distanceKm.isFinite || distanceKm < 0) return null;
  final value = distanceKm < 1
      ? '${(distanceKm * 1000).round()} م'
      : '${distanceKm.toStringAsFixed(1)} كم';
  return compact ? '≈ $value' : 'حوالي $value';
}
