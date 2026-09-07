import '../models/search_intent.dart';
import '../api/public_api_models.dart';
import '../utils/city_search_query.dart';
import '../utils/pilot_area_filter.dart';
import 'location_catalog_resolver.dart';

class UnifiedSearchQuery {
  const UnifiedSearchQuery._({
    required this.original,
    required this.normalized,
    required this.cityQuery,
    required this.area,
    required this.intent,
  });

  factory UnifiedSearchQuery.parse(String rawQuery) {
    final normalized = UnifiedSearchNormalizer.normalize(rawQuery);
    final cityQuery = CitySearchQuery.parse(normalized);
    final area = extractPilotArea(cityQuery.searchText ?? '');
    final searchText = area == null
        ? cityQuery.searchText
        : removePilotArea(cityQuery.searchText ?? '', area);
    return UnifiedSearchQuery._(
      original: rawQuery,
      normalized: normalized,
      cityQuery: CitySearchQuery(
        originalText: cityQuery.originalText,
        searchText: searchText?.isEmpty ?? true ? null : searchText,
        city: cityQuery.city,
      ),
      area: area,
      intent: SearchIntent.parse(
        cityQuery.searchText ?? '',
        context: normalized,
      ),
    );
  }

  final String original;
  final String normalized;
  final CitySearchQuery cityQuery;
  final String? area;

  String? get city =>
      cityQuery.city?.name ?? (area == null ? null : pilotAreaCity);
  final SearchIntent intent;

  bool get isMeaningful =>
      (cityQuery.searchText?.isNotEmpty ?? false) ||
      cityQuery.city != null ||
      intent.hasStructuredSearch;
}

class UnifiedSearchRequest {
  const UnifiedSearchRequest({
    required this.text,
    required this.minDiscount,
    required this.invalidPercent,
    this.cityId,
    this.areaId,
  });

  final String? text;
  final int? minDiscount;
  final bool invalidPercent;
  final String? cityId;
  final String? areaId;
}

class UnifiedSearchRequestBuilder {
  const UnifiedSearchRequestBuilder._();

  static UnifiedSearchRequest build(
    UnifiedSearchQuery query, {
    required bool categoryIntentMapped,
    PublicLocationCatalog? catalog,
    String? sharedCityId,
    String? sharedAreaId,
  }) {
    final intent = query.intent;
    final text = query.area != null
        ? query.cityQuery.searchText
        : intent.hasStructuredSearch && categoryIntentMapped
            ? intent.requestSearchText
            : query.cityQuery.searchText;
    final resolved = catalog == null
        ? null
        : LocationCatalogResolver.resolve(
            text ?? '',
            catalog,
            sharedCityId: sharedCityId,
            sharedAreaId: sharedAreaId,
          );
    return UnifiedSearchRequest(
      text: resolved?.text ?? text,
      minDiscount: intent.minimumDiscountPercent,
      invalidPercent: intent.hasInvalidDiscountPercent,
      cityId: resolved?.cityId ?? sharedCityId,
      areaId: resolved?.areaId ?? sharedAreaId,
    );
  }
}

class UnifiedSearchNormalizer {
  const UnifiedSearchNormalizer._();

  static String normalize(String value) {
    var result = value.trim().toLowerCase();
    result = result.replaceAll(RegExp(r'[\u064B-\u065F\u0670]'), '');
    result = result
        .replaceAll('\u0623', '\u0627')
        .replaceAll('\u0625', '\u0627')
        .replaceAll('\u0622', '\u0627')
        .replaceAll('\u0649', '\u064A')
        .replaceAll('\u0629', '\u0647')
        .replaceAll('\u0640', '')
        .replaceAll('\u066A', '%');
    const digits =
        '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';
    for (var index = 0; index < digits.length; index += 1) {
      result = result.replaceAll(digits[index], '$index');
    }
    return result
        .replaceAll(RegExp(r'[^\p{L}\p{N}%]+', unicode: true), ' ')
        .replaceAll(RegExp(r'\s+'), ' ')
        .trim();
  }
}
