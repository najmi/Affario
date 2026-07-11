import '../mock_data/mock_models.dart';

class CitySearchQuery {
  const CitySearchQuery({
    required this.originalText,
    required this.searchText,
    required this.city,
  });

  final String originalText;
  final String? searchText;
  final CitySearchMatch? city;

  static CitySearchQuery parse(String value) {
    final original = value.trim();
    final normalized = _normalizeArabic(original);
    var remaining = original;
    CitySearchMatch? match;

    for (final city in _knownCities) {
      for (final alias in city.aliases) {
        final normalizedAlias = _normalizeArabic(alias);
        if (_containsToken(normalized, normalizedAlias)) {
          match = city;
          remaining = _removeCityAliases(remaining, city.aliases);
          break;
        }
      }
      if (match != null) break;
    }

    final cleaned = remaining.replaceAll(RegExp(r'\s+'), ' ').trim();
    return CitySearchQuery(
      originalText: original,
      searchText: cleaned.isEmpty ? null : cleaned,
      city: match,
    );
  }

  List<MockDeal> filterDeals(List<MockDeal> deals) {
    final cityMatch = city;
    if (cityMatch == null) return deals;
    return deals
        .where((deal) => cityMatch.matchesResult(_dealText(deal)))
        .toList(growable: false);
  }

  List<MockStore> filterStores(List<MockStore> stores) {
    final cityMatch = city;
    if (cityMatch == null) return stores;
    return stores
        .where((store) => cityMatch.matchesResult(_storeText(store)))
        .toList(growable: false);
  }
}

class CitySearchMatch {
  const CitySearchMatch({
    required this.name,
    required this.aliases,
    this.areaHints = const [],
    this.isDefaultCity = false,
  });

  final String name;
  final List<String> aliases;
  final List<String> areaHints;
  final bool isDefaultCity;

  bool matchesResult(String value) {
    final normalized = _normalizeArabic(value);
    if (_hasCityEvidence(normalized, this)) return true;

    // Tripoli is the current default market. Some MVP offers still do not
    // expose city text, so keep neutral results unless another city is explicit.
    if (isDefaultCity) {
      return !_hasOtherCityEvidence(normalized, this);
    }

    return false;
  }
}

const _knownCities = [
  CitySearchMatch(
    name: 'طرابلس',
    aliases: ['طرابلس'],
    areaHints: [
      'قرقارش',
      'حي الأندلس',
      'بن عاشور',
      'عين زارة',
      'تاجوراء',
      'سوق الجمعة',
      'زاوية الدهماني',
      'المدينة القديمة',
      'النوفليين',
      'الظهرة',
    ],
    isDefaultCity: true,
  ),
  CitySearchMatch(
    name: 'بنغازي',
    aliases: ['بنغازي', 'بنغازى'],
    areaHints: [
      'الليثي',
      'البركة',
      'الهواري',
      'الكويفية',
      'الصابري',
    ],
  ),
  CitySearchMatch(name: 'مصراتة', aliases: ['مصراتة', 'مصراته']),
  CitySearchMatch(name: 'الزاوية', aliases: ['الزاوية', 'زاوية']),
  CitySearchMatch(name: 'سبها', aliases: ['سبها']),
  CitySearchMatch(name: 'البيضاء', aliases: ['البيضاء', 'البيضا']),
  CitySearchMatch(name: 'زليتن', aliases: ['زليتن']),
  CitySearchMatch(name: 'الخمس', aliases: ['الخمس']),
  CitySearchMatch(name: 'اجدابيا', aliases: ['اجدابيا', 'أجدابيا']),
  CitySearchMatch(name: 'درنة', aliases: ['درنة']),
];

bool _containsToken(String value, String token) {
  return RegExp('(^|\\s)${RegExp.escape(token)}(\\s|\$)').hasMatch(value);
}

String _dealText(MockDeal deal) {
  return [
    deal.title,
    deal.storeName,
    deal.category,
    deal.area,
    deal.locationAddress,
  ].whereType<String>().join(' ');
}

String _storeText(MockStore store) {
  return [
    store.name,
    store.category,
    store.area,
    store.address,
  ].whereType<String>().join(' ');
}

bool _hasCityEvidence(String normalized, CitySearchMatch city) {
  for (final alias in city.aliases) {
    if (normalized.contains(_normalizeArabic(alias))) return true;
  }
  for (final area in city.areaHints) {
    if (normalized.contains(_normalizeArabic(area))) return true;
  }
  return false;
}

bool _hasOtherCityEvidence(String normalized, CitySearchMatch selectedCity) {
  for (final city in _knownCities) {
    if (identical(city, selectedCity)) continue;
    if (_hasCityEvidence(normalized, city)) return true;
  }
  return false;
}

String _removeCityAliases(String value, List<String> aliases) {
  var result = value;
  for (final alias in aliases) {
    result = result.replaceAll(
      RegExp('(^|\\s)${RegExp.escape(alias)}(\\s|\$)'),
      ' ',
    );
  }
  return result;
}

String _normalizeArabic(String value) {
  return value
      .replaceAll('أ', 'ا')
      .replaceAll('إ', 'ا')
      .replaceAll('آ', 'ا')
      .replaceAll('ى', 'ي')
      .replaceAll('ة', 'ه')
      .trim();
}
