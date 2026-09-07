import '../mock_data/mock_models.dart';

enum OfferStatusCue { endingSoon, newOffer }

OfferStatusCue? offerStatusCue(MockDeal deal, {DateTime? now}) {
  final current = now ?? DateTime.now();
  final today = DateTime(current.year, current.month, current.day);
  final end = _dateOnly(DateTime.tryParse(deal.endDate ?? ''));
  if (end != null) {
    final remainingDays = end.difference(today).inDays;
    if (remainingDays >= 0 && remainingDays <= 2) {
      return OfferStatusCue.endingSoon;
    }
  }
  final created = DateTime.tryParse(deal.createdAt ?? '');
  if (created == null) return null;
  final createdDay = _dateOnly(created);
  if (createdDay == null) return null;
  final ageDays = today.difference(createdDay).inDays;
  return ageDays >= 0 && ageDays <= 3 ? OfferStatusCue.newOffer : null;
}

String offerStatusCueLabel(OfferStatusCue cue) =>
    cue == OfferStatusCue.endingSoon ? 'ينتهي قريباً' : 'جديد';

DateTime? _dateOnly(DateTime? value) =>
    value == null ? null : DateTime(value.year, value.month, value.day);
