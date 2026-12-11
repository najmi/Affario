export const DEV_QA_UUID_PREFIX = '00000000-0000-4000-9731-';
const id = (value) => `${DEV_QA_UUID_PREFIX}${String(value).padStart(12, '0')}`;

export const sharedReferences = {
  cityId: '00000000-0000-4000-8003-000000000001',
  categories: {
    cafe: '00000000-0000-4000-8002-000000000001',
    dailyShopping: '00000000-0000-4000-8002-000000000002',
    restaurant: '00000000-0000-4000-8002-000000000005',
    bakery: '00000000-0000-4000-8002-000000000007',
    fashion: '00000000-0000-4000-8002-000000000008',
    electronics: '00000000-0000-4000-8002-000000000009',
    homeAppliances: '00000000-0000-4000-8002-000000000011',
    healthPharmacy: '00000000-0000-4000-8002-000000000006',
  },
  areas: {
    andalus: '00000000-0000-4000-8004-000000000001',
    gargares: '00000000-0000-4000-8004-000000000002',
    nawfalyeen: '00000000-0000-4000-8004-000000000005',
    tajoura: '00000000-0000-4000-8004-000000000008',
    janzour: '00000000-0000-4000-8004-000000000015',
  },
};

const definitions = [
  ['cafe_rawq', 'مقهى رَوق', 'cafe', 'andalus', 'شارع الجرابة، حي الأندلس، طرابلس', 32.8761, 13.1764],
  ['bait_almathaq', 'بيت المذاق', 'restaurant', 'gargares', 'شارع رئيسي، قرقارش، طرابلس', 32.8872, 13.1913],
  ['lamsat_anaqa', 'لمسة أناقة', 'fashion', 'nawfalyeen', 'شارع النوفليين، طرابلس', 32.8811, 13.1987],
  ['sallat_albait', 'سلة البيت', 'dailyShopping', 'tajoura', 'طريق تاجوراء، طرابلس', 32.9003, 13.3501],
  ['sukkar_w_zubda', 'سكر وزبدة', 'bakery', 'andalus', 'شارع عمر المختار، حي الأندلس، طرابلس', 32.8736, 13.1832],
  ['tech_point', 'تك بوينت', 'electronics', 'gargares', 'شارع قرقارش، طرابلس', 32.8904, 13.1849],
  ['baitak_ajmal', 'بيتك أجمل', 'homeAppliances', 'tajoura', 'الطريق الساحلي، تاجوراء، طرابلس', 32.9068, 13.3648],
  ['nadara', 'نظارة', 'fashion', 'nawfalyeen', 'شارع الاستقلال، النوفليين، طرابلس', 32.8849, 13.2041],
];

function storeFromDefinition([mediaSlug, nameAr, categoryKey, areaKey, address, latitude, longitude], index) {
  const mediaBase = 301 + index * 4;
  const offerBase = 401 + index * 2;
  const imageBase = 501 + index * 2;
  return {
    id: id(101 + index),
    branchId: id(201 + index),
    slug: `dev-qa-${mediaSlug.replaceAll('_', '-')}`,
    mediaSlug,
    nameAr,
    categoryId: sharedReferences.categories[categoryKey],
    areaId: sharedReferences.areas[areaKey],
    address,
    latitude,
    longitude,
    description: `بيانات QA محلية لمتجر ${nameAr}.`,
    logoMediaId: id(mediaBase),
    coverMediaId: id(mediaBase + 1),
    offers: [1, 2].map((number, offerIndex) => ({
      id: id(offerBase + offerIndex),
      imageId: id(imageBase + offerIndex),
      mediaId: id(mediaBase + 2 + offerIndex),
      title: `عرض ${nameAr} ${offerIndex + 1}`,
      description: `عرض QA محلي من ${nameAr}.`,
      priceBefore: 50 + index * 10 + offerIndex * 5,
      priceAfter: 38 + index * 8 + offerIndex * 4,
      endsOffsetDays: 14 + offerIndex * 7,
      path: `backend/showcase_media/${mediaSlug}/offers/offer_${String(number).padStart(2, '0')}.webp`,
    })),
  };
}

export const mediaEntries = (store) => {
  if (!store.mediaSlug) return [];
  return [
    { id: store.logoMediaId, usage: 'store_logo', path: `backend/showcase_media/${store.mediaSlug}/logo.webp` },
    { id: store.coverMediaId, usage: 'store_cover', path: `backend/showcase_media/${store.mediaSlug}/cover.webp` },
    ...store.offers.map((offer) => ({ id: offer.mediaId, usage: 'deal_image', path: offer.path, offer })),
  ];
};

// Slots 0–3 were created before it was confirmed that canonical Showcase
// already owns these identities. They exist only to provide exact cleanup IDs.
const duplicateShowcaseStores = definitions.slice(0, 4).map(storeFromDefinition);

// Keep the original deterministic slots for the four Dev-QA-only identities.
export const stores = definitions
  .slice(4)
  .map((definition, index) => storeFromDefinition(definition, index + 4));

// Media-free, deterministic geographic controls for Nearby QA. They never
// reuse branded Showcase media; their purpose is obvious distance and order
// verification across the same category from a real Tripoli device.
const geographicDefinitions = [
  ['restaurant', 'QA مطعم — قرقارش', 'gargares', 'قرقارش، طرابلس', 32.8872, 13.1913, 10, 10, 0],
  ['restaurant', 'QA مطعم — وسط طرابلس', 'nawfalyeen', 'وسط طرابلس، النوفليين', 32.8811, 13.1987, 50, 5, 3],
  ['restaurant', 'QA مطعم — جنزور', 'janzour', 'جنزور، طرابلس', 32.9367, 13.0200, 30, 1, 7],
  ['restaurant', 'QA مطعم — تاجوراء', 'tajoura', 'تاجوراء، طرابلس', 32.9068, 13.3648, 20, 14, 5],
  ['cafe', 'QA مقهى — قرقارش', 'gargares', 'قرقارش، طرابلس', 32.8904, 13.1849, 15, 12, 1],
  ['cafe', 'QA مقهى — وسط طرابلس', 'nawfalyeen', 'وسط طرابلس، النوفليين', 32.8849, 13.2041, 45, 4, 4],
  ['cafe', 'QA مقهى — جنزور', 'janzour', 'جنزور، طرابلس', 32.9342, 13.0304, 25, 2, 8],
  ['cafe', 'QA مقهى — تاجوراء', 'tajoura', 'تاجوراء، طرابلس', 32.9003, 13.3501, 35, 8, 6],
  ['electronics', 'QA إلكترونيات — قرقارش', 'gargares', 'قرقارش، طرابلس', 32.8920, 13.1880, 12, 11, 2],
  ['electronics', 'QA إلكترونيات — وسط طرابلس', 'nawfalyeen', 'وسط طرابلس، النوفليين', 32.8800, 13.2100, 55, 3, 5],
  ['electronics', 'QA إلكترونيات — جنزور', 'janzour', 'جنزور، طرابلس', 32.9400, 13.0120, 28, 1, 9],
  ['electronics', 'QA إلكترونيات — تاجوراء', 'tajoura', 'تاجوراء، طرابلس', 32.9120, 13.3700, 38, 7, 7],
  ['fashion', 'QA ملابس — وسط طرابلس', 'nawfalyeen', 'وسط طرابلس، النوفليين', 32.8780, 13.2010, 25, 9, 2],
  ['bakery', 'QA مخبز — جنزور', 'janzour', 'جنزور، طرابلس', 32.9300, 13.0400, 35, 6, 4],
  ['healthPharmacy', 'QA صيدلية — تاجوراء', 'tajoura', 'تاجوراء، طرابلس', 32.9080, 13.3580, 20, 5, 6],
];

function geographicStore(
  [categoryKey, nameAr, areaKey, address, latitude, longitude, discountValue, endsOffsetDays, createdOffsetDays],
  index,
) {
  const slot = 120 + index;
  return {
    id: id(slot),
    branchId: id(220 + index),
    slug: `dev-qa-geography-${slot}`,
    nameAr,
    categoryId: sharedReferences.categories[categoryKey],
    areaId: sharedReferences.areas[areaKey],
    address,
    latitude,
    longitude,
    description: `سجل QA جغرافي محلي للتحقق من ترتيب قريب منك: ${nameAr}.`,
    offers: [
      {
        id: id(620 + index),
        title: `عرض ${nameAr}`,
        description: `عرض QA جغرافي لاختبار المسافة والخصم والانتهاء في ${address}.`,
        priceBefore: 100,
        priceAfter: 100 - discountValue,
        endsOffsetDays,
        createdOffsetDays,
      },
    ],
  };
}

export const geographicStores = geographicDefinitions.map(geographicStore);
export const allStores = [...stores, ...geographicStores];

export const duplicateShowcaseCleanup = {
  storeIds: duplicateShowcaseStores.map((store) => store.id),
  branchIds: duplicateShowcaseStores.map((store) => store.branchId),
  dealIds: duplicateShowcaseStores.flatMap((store) => store.offers.map((offer) => offer.id)),
  dealImageIds: duplicateShowcaseStores.flatMap((store) => store.offers.map((offer) => offer.imageId)),
  mediaIds: duplicateShowcaseStores.flatMap((store) => mediaEntries(store).map((entry) => entry.id)),
  uploadFilenames: duplicateShowcaseStores.flatMap((store) =>
    mediaEntries(store).map((entry) => `dev-qa-${entry.id}.webp`),
  ),
};

export const includedAssetPaths = stores.flatMap((store) => mediaEntries(store).map((entry) => entry.path));
