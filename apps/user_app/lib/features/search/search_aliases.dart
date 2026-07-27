import 'search_text_normalizer.dart';

const searchAliasGroups = <String, List<String>>{
  'cafes': [
    'كافي',
    'كافيه',
    'كافيهات',
    'كافية',
    'قهوة',
    'قهوه',
    'كوفي',
    'cafe',
    'coffee'
  ],
  'food_drinks': [
    'لاتيه',
    'كابتشينو',
    'عصير',
    'عصائر',
    'كريب',
    'حلويات',
    'افطار',
    'إفطار',
    'فطور',
    'مشروبات'
  ],
  'pharmacy': [
    'صيدلية',
    'صيدليات',
    'دواء',
    'ادوية',
    'أدوية',
    'صحة',
    'مستحضرات طبية'
  ],
  'fashion': [
    'ملابس',
    'ازياء',
    'أزياء',
    'موضة',
    'حقائب',
    'اكسسوارات',
    'إكسسوارات'
  ],
  'daily_shopping': [
    'بقالة',
    'مواد غذائية',
    'سوبر ماركت',
    'تسوق يومي',
    'احتياجات البيت',
    'مواد تنظيف'
  ],
};

String? searchAliasGroupFor(String value) {
  final normalized = SearchTextNormalizer.normalize(value);
  for (final entry in searchAliasGroups.entries) {
    if (entry.value.map(SearchTextNormalizer.normalize).contains(normalized))
      return entry.key;
  }
  return null;
}
