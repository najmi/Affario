import 'image_url_helper.dart';
import 'public_api_models.dart';
import '../location/offer_area_resolver.dart';
import '../models/category_display_config.dart';
import '../mock_data/mock_models.dart';

MockCategory categoryToMock(Category category, int index) {
  const colors = [0xFF155EEF, 0xFF10B981, 0xFFE11D48, 0xFFF5B700];
  return MockCategory(
    id: category.id,
    name: approvedCategoryLabelFromRaw(category.nameAr),
    icon: category.icon ?? _iconFromSlug(category.slug),
    colorValue: colors[index % colors.length],
  );
}

MockDeal offerToMock(PublicOffer offer) {
  final resolvedArea = OfferAreaResolver.resolve(offer);
  return MockDeal(
    id: offer.id,
    title: safeDisplayText(offer.title, fallback: '\u0639\u0631\u0636 Affario'),
    storeName: safeDisplayText(
      offer.store?.nameAr,
      fallback: '\u0645\u062a\u062c\u0631 Affario',
    ),
    category: approvedCategoryLabelFromRaw(offer.category?.nameAr),
    area: resolvedArea.displayLocation,
    discountLabel: offer.displayDiscountLabel ??
        (offer.discountValue == null ? '' : '${offer.discountValue!.round()}%'),
    endsIn: offerExpiryLabel(offer.endDate),
    endDate: offer.endDate,
    createdAt: offer.createdAt,
    availabilityNote: safeDisplayText(
      offer.availabilityNote ?? offer.terms,
      fallback:
          '\u064a\u0631\u062c\u0649 \u0627\u0644\u062a\u0623\u0643\u062f \u0645\u0646 \u062a\u0648\u0641\u0631 \u0627\u0644\u0639\u0631\u0636 \u0642\u0628\u0644 \u0627\u0644\u0632\u064a\u0627\u0631\u0629.',
    ),
    status: offer.status ?? offer.availabilityStatus,
    pauseReason: offer.pauseReason,
    discountPercent:
        offer.discountType == 'percentage' ? offer.discountValue : null,
    imageUrl: ImageUrlHelper.resolve(offer.imageUrl),
    storeId: offer.store?.id,
    // Keep the nested public-offer value intact. StoreLogoAvatar resolves this
    // API-relative URL exactly once at render time.
    storeLogoImageUrl: offer.store?.logoImageUrl,
    storeLogoThumbnailUrl:
        offer.store?.logoThumbnailUrl ?? offer.store?.logoImageUrl,
    categoryId: offer.category?.id,
    shareUrl: offer.shareUrl,
    deepLink: offer.deepLink,
    locationAddress: resolvedArea.fullLocation,
    latitude: offer.branch?.latitude,
    longitude: offer.branch?.longitude,
    nearestBranchId: offer.nearestBranchId,
    distanceKm: offer.distanceKm,
    branchScopedBranchId: offer.scope == 'branch' ? offer.branch?.id : null,
    offerBranchName: offer.scope == 'branch' ? offer.branch?.name : null,
    offerBranchAddress: offer.scope == 'branch' ? offer.branch?.address : null,
    isStoreScoped: offer.scope == 'store',
    navigationBranchId: offer.navigationBranchId ?? offer.branch?.id,
    navigationLatitude: offer.navigationLatitude ?? offer.branch?.latitude,
    navigationLongitude: offer.navigationLongitude ?? offer.branch?.longitude,
  );
}

MockStore storeSummaryToMock(PublicStoreSummary store) {
  return MockStore(
    id: store.id,
    name: safeDisplayText(store.nameAr,
        fallback: '\u0645\u062a\u062c\u0631 Affario'),
    category: approvedCategoryLabelFromRaw(store.category?.nameAr),
    area: safeLocationText(
      store.nearestBranchAreaName ??
          store.matchedBranchAreaName ??
          store.address,
    ),
    branches: store.branchCount,
    hasActiveDeals: store.activeOfferCount > 0,
    logoImageUrl: ImageUrlHelper.resolve(store.logoImageUrl),
    logoThumbnailUrl: ImageUrlHelper.resolve(store.logoThumbnailUrl) ??
        ImageUrlHelper.resolve(store.logoImageUrl),
    coverImageUrl: ImageUrlHelper.resolve(store.coverImageUrl),
    coverCardImageUrl: ImageUrlHelper.resolve(store.coverCardImageUrl) ??
        ImageUrlHelper.resolve(store.coverImageUrl),
    activeOfferCount: store.activeOfferCount,
    address: safeLocationText(store.address),
    nearestBranchId: store.nearestBranchId,
    distanceKm: store.distanceKm,
    shareUrl: '/stores/${store.id}',
    availabilityStatus: store.availabilityStatus,
  );
}

MockStore storeToMock(PublicStore store) {
  return MockStore(
    id: store.id,
    name: safeDisplayText(store.nameAr,
        fallback: '\u0645\u062a\u062c\u0631 Affario'),
    category: approvedCategoryLabelFromRaw(store.category?.nameAr),
    area: safeLocationText(store.address),
    branches: store.branches.length,
    hasActiveDeals: store.offers.isNotEmpty || store.activeOfferCount > 0,
    logoImageUrl: ImageUrlHelper.resolve(store.logoImageUrl),
    logoThumbnailUrl: ImageUrlHelper.resolve(store.logoThumbnailUrl) ??
        ImageUrlHelper.resolve(store.logoImageUrl),
    coverImageUrl: ImageUrlHelper.resolve(store.coverImageUrl),
    coverCardImageUrl: ImageUrlHelper.resolve(store.coverCardImageUrl) ??
        ImageUrlHelper.resolve(store.coverImageUrl),
    activeOfferCount: store.activeOfferCount,
    phone: store.phone,
    whatsapp: store.whatsapp,
    address: safeLocationText(store.address),
    latitude: store.latitude,
    longitude: store.longitude,
    shareUrl: store.shareUrl ?? '/stores/${store.id}',
  );
}

String compactLocationText(String? value) {
  final text = safeLocationText(value);
  if (text == 'الموقع غير محدد') return text;

  final parts = text
      .split(RegExp(r'[،,/\\|\n\r]+'))
      .map((part) => part.trim())
      .where((part) => part.isNotEmpty)
      .toList(growable: false);

  if (parts.isEmpty) return text;

  // Addresses commonly arrive as: street, area, city.
  // Prefer the most useful compact neighborhood segment rather than
  // a generic street description such as "شارع رئيسي".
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

  // Common address shapes:
  // street, area, city  -> choose area
  // area, city          -> choose area
  // city / area         -> keep both in a compact readable form
  if (usefulParts.length >= 3) {
    return usefulParts[usefulParts.length - 2];
  }
  if (usefulParts.length == 2) {
    final first = usefulParts.first;
    final second = usefulParts.last;
    final knownCities = {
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

String safeLocationText(String? value) {
  return safeDisplayText(
    value,
    fallback:
        '\u0627\u0644\u0645\u0648\u0642\u0639 \u063a\u064a\u0631 \u0645\u062d\u062f\u062f',
  );
}

String safeDisplayText(String? value, {required String fallback}) {
  final text = value?.trim() ?? '';
  if (text.isEmpty) return fallback;
  if (_looksInvalidDisplayText(text)) return fallback;
  return text;
}

bool _looksInvalidDisplayText(String text) {
  final visible = text.replaceAll(RegExp(r'\s+'), '');
  if (visible.isEmpty) return true;
  if (visible.contains('????')) return true;
  final questionMarks = '?'.allMatches(visible).length;
  if (questionMarks >= 3 && questionMarks / visible.length >= 0.35) {
    return true;
  }
  if (text.contains('undefined') || text.contains('null')) return true;
  if (text.contains('{"') || text.contains('":')) return true;
  if (RegExp(r'^[\?\-\s]+$').hasMatch(text)) return true;
  return false;
}

String _iconFromSlug(String? slug) {
  if (slug == null) return 'category';
  if (slug.contains('coffee') || slug.contains('cafe')) return 'coffee';
  if (slug.contains('market') || slug.contains('shop')) return 'cart';
  if (slug.contains('restaurant') || slug.contains('food')) return 'restaurant';
  if (slug.contains('pharmacy')) return 'pharmacy';
  return 'category';
}

String offerExpiryLabel(String? endDate, {DateTime? now}) {
  if (endDate == null || endDate.isEmpty) {
    return '\u0633\u0627\u0631\u064a \u062d\u0627\u0644\u064a\u0627\u064b';
  }
  final date = DateTime.tryParse(endDate);
  if (date == null)
    return '\u0633\u0627\u0631\u064a \u062d\u0627\u0644\u064a\u0627\u064b';

  // Public publishability is date-only and uses the backend's UTC day.
  // Interpret the server's YYYY-MM-DD value in that same calendar system so
  // a still-publishable offer is never labelled expired on the client.
  final reference = (now ?? DateTime.now()).toUtc();
  final today = DateTime.utc(reference.year, reference.month, reference.day);
  final endDay = DateTime.utc(date.year, date.month, date.day);
  final days = endDay.difference(today).inDays;

  if (days < 0)
    return '\u0627\u0646\u062a\u0647\u0649 \u0627\u0644\u0639\u0631\u0636';
  if (days == 0)
    return '\u064a\u0646\u062a\u0647\u064a \u0627\u0644\u064a\u0648\u0645';
  if (days == 1)
    return '\u064a\u0646\u062a\u0647\u064a \u063a\u062f\u0627\u064b';
  if (days == 2) return 'ينتهي خلال يومين';
  if (days <= 10) return 'ينتهي خلال $days أيام';
  if (days <= 30) return 'ينتهي خلال $days يوماً';
  return '$offerExpiryDatePrefix${endDay.day} ${arabicMonthNames[endDay.month - 1]} ${endDay.year}';
}

/// Start of the expiry label for offers ending more than 30 days from now.
const offerExpiryDatePrefix = 'ينتهي في ';

const arabicMonthNames = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];
