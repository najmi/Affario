import '../api/public_api_models.dart';

/// Customer-facing location text for offer cards. Facet identity is supplied
/// by the backend's structured area IDs; it is never inferred from an address.
class ResolvedOfferArea {
  const ResolvedOfferArea({
    required this.displayLocation,
    required this.fullLocation,
  });

  final String displayLocation;
  final String fullLocation;
}

class OfferAreaResolver {
  const OfferAreaResolver._();

  static ResolvedOfferArea resolve(PublicOffer offer) {
    final address = _firstPresent([
      offer.branch?.address,
      offer.store?.address,
    ]);
    // A store-wide offer has no single branch, so with no address the honest
    // label is "all branches" rather than "location not set".
    if (offer.scope == 'store' &&
        safeOfferLocationText(address) == _unknownLocation) {
      return const ResolvedOfferArea(
        displayLocation: storeWideOfferLocation,
        fullLocation: storeWideOfferLocation,
      );
    }
    return ResolvedOfferArea(
      displayLocation: compactOfferLocationText(address),
      fullLocation: safeOfferLocationText(address),
    );
  }

  static String? _firstPresent(Iterable<String?> values) {
    for (final value in values) {
      final trimmed = value?.trim();
      if (trimmed != null && trimmed.isNotEmpty) return trimmed;
    }
    return null;
  }
}

String compactOfferLocationText(String? value) {
  final text = safeOfferLocationText(value);
  if (text == _unknownLocation) return text;

  final parts = text
      .split(RegExp(r'[,،/\\|\n\r]+'))
      .map((part) => part.trim())
      .where((part) => part.isNotEmpty)
      .toList(growable: false);
  if (parts.isEmpty) return text;

  const genericParts = {
    'شارع رئيسي',
    'الشارع الرئيسي',
    'طريق رئيسي',
    'الطريق الرئيسي',
    'شارع',
    'طريق',
  };
  final usefulParts = parts
      .where((part) => !genericParts.contains(part))
      .toList(growable: false);
  if (usefulParts.isEmpty) return parts.last;
  if (usefulParts.length >= 3) return usefulParts[usefulParts.length - 2];
  if (usefulParts.length == 2) {
    final first = usefulParts.first;
    final second = usefulParts.last;
    const knownCities = {
      'طرابلس',
      'بنغازي',
      'مصراتة',
      'الزاوية',
      'سبها',
      'زليتن',
      'الخمس',
      'البيضاء',
      'درنة',
      'طبرق',
    };
    if (knownCities.contains(first)) return '$first / $second';
    if (knownCities.contains(second)) return '$second / $first';
    return first;
  }
  return usefulParts.first;
}

const _unknownLocation = 'الموقع غير محدد';
const storeWideOfferLocation = 'كل فروع المتجر';

String safeOfferLocationText(String? value) {
  final text = value?.trim() ?? '';
  if (text.isEmpty || _looksInvalidDisplayText(text)) return _unknownLocation;
  return text;
}

bool _looksInvalidDisplayText(String text) {
  final visible = text.replaceAll(RegExp(r'\s+'), '');
  if (visible.isEmpty || visible.contains('????')) return true;
  final questionMarks = '?'.allMatches(visible).length;
  if (questionMarks >= 3 && questionMarks / visible.length >= 0.35) {
    return true;
  }
  return text.contains('undefined') ||
      text.contains('null') ||
      text.contains('{"') ||
      text.contains('":') ||
      RegExp(r'^[\?\-\s]+$').hasMatch(text);
}
