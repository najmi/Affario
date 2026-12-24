/// Arabic count phrases. Arabic nouns change with the number:
/// 1 → "عرض واحد", 2 → "عرضان", 3–10 → "3 عروض", 11–99 → "15 عرضاً",
/// round hundreds and 101–102 → "100 عرض". Showing "45 عروض" reads as a
/// grammar mistake to Arabic readers.
class ArabicCountForms {
  const ArabicCountForms({
    required this.one,
    required this.two,
    required this.few,
    required this.many,
    required this.single,
  });

  /// For exactly 1, written without the digit (e.g. "عرض واحد").
  final String one;

  /// Dual, written without the digit (e.g. "عرضان").
  final String two;

  /// After 3–10 (e.g. "عروض").
  final String few;

  /// After 11–99 (e.g. "عرضاً").
  final String many;

  /// After round hundreds and 101–102 (e.g. "عرض").
  final String single;
}

String arabicCount(int count, ArabicCountForms forms) {
  if (count == 1) return forms.one;
  if (count == 2) return forms.two;
  final lastTwo = count % 100;
  final String noun;
  if (count == 0) {
    noun = forms.few;
  } else if (lastTwo >= 3 && lastTwo <= 10) {
    noun = forms.few;
  } else if (lastTwo >= 11) {
    noun = forms.many;
  } else {
    noun = forms.single;
  }
  return '$count $noun';
}

const offerCountForms = ArabicCountForms(
  one: 'عرض واحد',
  two: 'عرضان',
  few: 'عروض',
  many: 'عرضاً',
  single: 'عرض',
);

const activeOfferCountForms = ArabicCountForms(
  one: 'عرض نشط',
  two: 'عرضان نشطان',
  few: 'عروض نشطة',
  many: 'عرضاً نشطاً',
  single: 'عرض نشط',
);

const storeCountForms = ArabicCountForms(
  one: 'متجر واحد',
  two: 'متجران',
  few: 'متاجر',
  many: 'متجراً',
  single: 'متجر',
);

const branchCountForms = ArabicCountForms(
  one: 'فرع واحد',
  two: 'فرعان',
  few: 'فروع',
  many: 'فرعاً',
  single: 'فرع',
);
