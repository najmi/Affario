const pilotAreaFilterOptions = [
  'بن عاشور',
  'حي الأندلس',
  'قرجي',
  'قرقارش',
  'زاوية الدهماني',
  'النوفليين',
  'الظهرة',
  'المدينة القديمة',
  'فشلوم',
  'سوق الجمعة',
  'تاجوراء',
  'عين زارة',
  'صلاح الدين',
  'الهضبة',
  'أبوسليم',
  'السراج',
  'غوط الشعال',
  'جنزور',
  'طريق المطار',
  'وسط المدينة',
  'منطقة تجارية',
];

bool matchesPilotArea(String? text, String area) {
  final normalizedText = _normalizeAreaText(text);
  final normalizedArea = _normalizeAreaText(area);
  if (normalizedText.isEmpty || normalizedArea.isEmpty) return false;
  return normalizedText.contains(normalizedArea);
}

String _normalizeAreaText(String? value) {
  return (value ?? '')
      .toLowerCase()
      .replaceAll('أ', 'ا')
      .replaceAll('إ', 'ا')
      .replaceAll('آ', 'ا')
      .replaceAll('ى', 'ي')
      .replaceAll('ة', 'ه')
      .replaceAll(RegExp(r'\s+'), ' ')
      .trim();
}
