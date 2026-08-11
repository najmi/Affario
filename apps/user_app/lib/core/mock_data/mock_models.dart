class MockCategory {
  const MockCategory({
    this.id,
    required this.name,
    required this.icon,
    required this.colorValue,
    this.activeOffersCount,
  });

  final String? id;
  final String name;
  final String icon;
  final int colorValue;
  final int? activeOffersCount;
}

class MockArea {
  const MockArea({
    required this.name,
    required this.city,
  });

  final String name;
  final String city;
}

class MockStore {
  const MockStore({
    required this.id,
    required this.name,
    required this.category,
    required this.area,
    required this.branches,
    required this.hasActiveDeals,
    this.logoImageUrl,
    this.logoThumbnailUrl,
    this.coverImageUrl,
    this.coverCardImageUrl,
    this.activeOfferCount = 0,
    this.phone,
    this.whatsapp,
    this.address,
    this.latitude,
    this.longitude,
    this.nearestBranchId,
    this.distanceKm,
    this.shareUrl,
  });

  final String id;
  final String name;
  final String category;
  final String area;
  final int branches;
  final bool hasActiveDeals;
  final String? logoImageUrl;
  final String? logoThumbnailUrl;
  final String? coverImageUrl;
  final String? coverCardImageUrl;
  final int activeOfferCount;
  final String? phone;
  final String? whatsapp;
  final String? address;
  final double? latitude;
  final double? longitude;
  final String? nearestBranchId;
  final double? distanceKm;
  final String? shareUrl;
}

class MockDeal {
  const MockDeal({
    required this.id,
    required this.title,
    required this.storeName,
    required this.category,
    required this.area,
    required this.discountLabel,
    required this.endsIn,
    required this.availabilityNote,
    this.discountPercent,
    this.imageUrl,
    this.storeId,
    this.storeLogoImageUrl,
    this.storeLogoThumbnailUrl,
    this.categoryId,
    this.shareUrl,
    this.deepLink,
    this.locationAddress,
    this.latitude,
    this.longitude,
    this.storePhone,
    this.storeWhatsApp,
  });

  final String id;
  final String title;
  final String storeName;
  final String category;
  final String area;
  final String discountLabel;
  final String endsIn;
  final String availabilityNote;
  final double? discountPercent;
  final String? imageUrl;
  final String? storeId;
  final String? storeLogoImageUrl;
  final String? storeLogoThumbnailUrl;
  final String? categoryId;
  final String? shareUrl;
  final String? deepLink;
  final String? locationAddress;
  final double? latitude;
  final double? longitude;
  final String? storePhone;
  final String? storeWhatsApp;
}
