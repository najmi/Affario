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
  },
  areas: {
    andalus: '00000000-0000-4000-8004-000000000001',
    gargares: '00000000-0000-4000-8004-000000000002',
    nawfalyeen: '00000000-0000-4000-8004-000000000005',
    tajoura: '00000000-0000-4000-8004-000000000008',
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

export const mediaEntries = (store) => [
  { id: store.logoMediaId, usage: 'store_logo', path: `backend/showcase_media/${store.mediaSlug}/logo.webp` },
  { id: store.coverMediaId, usage: 'store_cover', path: `backend/showcase_media/${store.mediaSlug}/cover.webp` },
  ...store.offers.map((offer) => ({ id: offer.mediaId, usage: 'deal_image', path: offer.path, offer })),
];

// Slots 0–3 were created before it was confirmed that canonical Showcase
// already owns these identities. They exist only to provide exact cleanup IDs.
const duplicateShowcaseStores = definitions.slice(0, 4).map(storeFromDefinition);

// Keep the original deterministic slots for the four Dev-QA-only identities.
export const stores = definitions
  .slice(4)
  .map((definition, index) => storeFromDefinition(definition, index + 4));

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
