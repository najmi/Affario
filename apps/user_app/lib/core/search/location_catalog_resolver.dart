import '../api/public_api_models.dart';
import 'unified_search.dart';

class ResolvedLocationQuery {
  const ResolvedLocationQuery({
    required this.text,
    this.cityId,
    this.cityLabel,
    this.areaId,
    this.areaLabel,
    required this.hasTypedLocation,
  });

  final String? text;
  final String? cityId;
  final String? cityLabel;
  final String? areaId;
  final String? areaLabel;
  final bool hasTypedLocation;
}

class LocationCatalogResolver {
  const LocationCatalogResolver._();

  static ResolvedLocationQuery resolve(
    String value,
    PublicLocationCatalog catalog, {
    String? sharedCityId,
    String? sharedAreaId,
  }) {
    var remaining = UnifiedSearchNormalizer.normalize(value);
    final cities = catalog.cities;
    final typedCity = _longestCity(remaining, cities);
    if (typedCity != null) remaining = _remove(remaining, typedCity.name);
    final candidateCities = typedCity == null
        ? (sharedCityId == null
            ? cities
            : cities.where((city) => city.id == sharedCityId).toList())
        : [typedCity];
    final area = _longestArea(remaining, candidateCities);
    if (area != null) remaining = _removeArea(remaining, area.name);
    final city = typedCity ??
        (area == null
            ? null
            : candidateCities.firstWhere(
                (item) => item.areas.any((entry) => entry.id == area.id)));
    final typed = typedCity != null || area != null;
    return ResolvedLocationQuery(
      text: remaining.isEmpty ? null : remaining,
      cityId: city?.id ?? (typed ? null : sharedCityId),
      cityLabel: city?.name,
      areaId: area?.id ?? (typed ? null : sharedAreaId),
      areaLabel: area?.name,
      hasTypedLocation: typed,
    );
  }

  static PublicCity? _longestCity(String value, List<PublicCity> cities) {
    final matches = cities.where((city) => _contains(value, city.name)).toList()
      ..sort((a, b) => b.name.length.compareTo(a.name.length));
    return matches.isEmpty ? null : matches.first;
  }

  static PublicArea? _longestArea(String value, Iterable<PublicCity> cities) {
    final matches = <PublicArea>[];
    for (final city in cities) {
      for (final area in city.areas) {
        if (_contains(value, area.name) ||
            _contains(value, _withoutDistrict(area.name))) matches.add(area);
      }
    }
    matches.sort((a, b) => b.name.length.compareTo(a.name.length));
    return matches.length == 1 ||
            (matches.isNotEmpty &&
                matches[0].name.length > matches[1].name.length)
        ? matches.firstOrNull
        : null;
  }

  static bool _contains(String value, String label) => RegExp(
          '(^|\\s)${RegExp.escape(UnifiedSearchNormalizer.normalize(label))}(?=\\s|\$)')
      .hasMatch(value);
  static String _withoutDistrict(String value) {
    final normalized = UnifiedSearchNormalizer.normalize(value);
    return normalized.startsWith('\u062d\u064a ')
        ? normalized.substring(3)
        : normalized;
  }

  static String _remove(String value, String label) => value
      .replaceAll(
          RegExp(
              '(^|\\s)${RegExp.escape(UnifiedSearchNormalizer.normalize(label))}(?=\\s|\$)'),
          ' ')
      .replaceAll(RegExp(r'\s+'), ' ')
      .trim();
  static String _removeArea(String value, String label) =>
      _remove(_remove(value, label), _withoutDistrict(label));
}
