/**
 * Canonical, fictional Showcase dataset.
 *
 * Every identifier below is deliberately reserved for Showcase use.  The
 * loader, verifier, and remover import these values instead of guessing from
 * names, dates, or general business fields.
 */
export const SHOWCASE_UUID_PREFIX = '00000000-0000-4000-9729-';
export const SHOWCASE_SLUG_PREFIX = 'showcase-';
export const SHOWCASE_OWNER_ID = `${SHOWCASE_UUID_PREFIX}000000000001`;
export const SHOWCASE_OWNER_EMAIL = 'showcase-owner@invalid.example';
export const SHOWCASE_OWNER_PHONE = '+000000000001';

export const sharedReferences = {
  cityId: '00000000-0000-4000-8003-000000000001',
  categories: {
    cafe: '00000000-0000-4000-8002-000000000001',
    restaurant: '00000000-0000-4000-8002-000000000005',
    fashion: '00000000-0000-4000-8002-000000000008',
    grocery: '00000000-0000-4000-8002-000000000002',
  },
  areas: {
    andalus: '00000000-0000-4000-8004-000000000001',
    gargares: '00000000-0000-4000-8004-000000000002',
    nawfalyeen: '00000000-0000-4000-8004-000000000005',
    tajoura: '00000000-0000-4000-8004-000000000008',
  },
};

const id = (value) => `${SHOWCASE_UUID_PREFIX}${String(value).padStart(12, '0')}`;
const offerImagePath = (slug, number) =>
  `backend/showcase_media/${slug}/offers/offer_${String(number).padStart(2, '0')}.webp`;

const definitions = [
  {
    id: id(101), merchantStoreId: id(151), branchId: id(201), slug: `${SHOWCASE_SLUG_PREFIX}cafe-rawq`, mediaBaseId: 301,
    mediaSlug: 'cafe_rawq', nameAr: 'مقهى رَوق', categoryId: sharedReferences.categories.cafe, areaId: sharedReferences.areas.andalus,
    address: 'شارع رئيسي، حي الأندلس، طرابلس', phone: '+000000000101', whatsapp: '000000000101',
    description: 'قهوة مختصة وجلسات هادئة في طرابلس.', isFeatured: true,
    offers: [
      ['قهوة اليوم مع كرواسون', 'قهوة مختصة مع كرواسون طازج.', 18, 13, 3, 1],
      ['خصم على المشروبات الباردة', 'أي مشروب بارد من قائمة الصيف.', 15, 11, 9, 2],
      ['جلسة قهوة لشخصين', 'قهوة وحلوى صغيرة لشخصين.', 42, 32, 14, 3],
    ],
  },
  {
    id: id(102), merchantStoreId: id(152), branchId: id(202), slug: `${SHOWCASE_SLUG_PREFIX}bait-almathaq`, mediaBaseId: 306,
    mediaSlug: 'bait_almathaq', nameAr: 'بيت المذاق', categoryId: sharedReferences.categories.restaurant, areaId: sharedReferences.areas.gargares,
    address: 'شارع رئيسي، قرقارش، طرابلس', phone: '+000000000102', whatsapp: '000000000102',
    description: 'وجبات ليبية وعربية بطعم منزلي.', isFeatured: true,
    offers: [
      ['طبق مشاوي مشكل', 'طبق مشاوي طازج لشخص واحد.', 48, 36, 11, 2],
      ['عشاء نهاية الأسبوع', 'اختيار من قائمة العشاء.', 65, 49, 16, 3],
    ],
  },
  {
    id: id(103), merchantStoreId: id(153), branchId: id(203), slug: `${SHOWCASE_SLUG_PREFIX}lamsat-anaqa`, mediaBaseId: 310,
    mediaSlug: 'lamsat_anaqa', nameAr: 'لمسة أناقة', categoryId: sharedReferences.categories.fashion, areaId: sharedReferences.areas.nawfalyeen,
    address: 'شارع رئيسي، النوفليين، طرابلس', phone: '+000000000103', whatsapp: '000000000103',
    description: 'اختيارات أنيقة للملابس والإكسسوارات.', isFeatured: false,
    offers: [
      ['خصم على العباءات', 'تشكيلة مختارة من العباءات.', 180, 135, 3, 1],
    ],
  },
  {
    id: id(104), merchantStoreId: id(154), branchId: id(204), slug: `${SHOWCASE_SLUG_PREFIX}sallat-albait`, mediaBaseId: 313,
    mediaSlug: 'sallat_albait', nameAr: 'سلة البيت', categoryId: sharedReferences.categories.grocery, areaId: sharedReferences.areas.tajoura,
    address: 'شارع رئيسي، تاجوراء، طرابلس', phone: '+000000000104', whatsapp: '000000000104',
    description: 'احتياجات يومية مختارة للبيت.', isFeatured: false,
    offers: [
      ['عرض خضار وفواكه', 'سلة موسمية طازجة.', 50, 39, 7, 2],
      ['مستلزمات الضيافة', 'مستلزمات طازجة للاستخدامات المنزلية اليومية.', 62, 48, 14, 3],
    ],
  },
];

export const stores = definitions.map((store, storeIndex) => ({
  ...store,
  logoPath: `backend/showcase_media/${store.mediaSlug}/logo.webp`,
  coverPath: `backend/showcase_media/${store.mediaSlug}/cover.webp`,
  offers: store.offers.map(([title, description, priceBefore, priceAfter, endsOffsetDays, assetNumber], offerIndex) => {
    const numericId = 401 + [0, 3, 5, 6][storeIndex] + offerIndex;
    const imageNumericId = 501 + [0, 3, 5, 6][storeIndex] + offerIndex;
    return {
      id: id(numericId), imageId: id(imageNumericId), mediaId: id(store.mediaBaseId + 2 + offerIndex),
      title, description, priceBefore, priceAfter, endsOffsetDays,
      imagePath: offerImagePath(store.mediaSlug, assetNumber),
    };
  }),
  logoMediaId: id(store.mediaBaseId),
  coverMediaId: id(store.mediaBaseId + 1),
}));

export const includedAssetPaths = stores.flatMap((store) => [
  store.logoPath,
  store.coverPath,
  ...store.offers.map((offer) => offer.imagePath),
]);

export const ownership = {
  uuidPrefix: SHOWCASE_UUID_PREFIX,
  slugPrefix: SHOWCASE_SLUG_PREFIX,
  ownerId: SHOWCASE_OWNER_ID,
  ownerEmail: SHOWCASE_OWNER_EMAIL,
  ownerPhone: SHOWCASE_OWNER_PHONE,
  storeIds: stores.map((store) => store.id),
  merchantStoreIds: stores.map((store) => store.merchantStoreId),
  branchIds: stores.map((store) => store.branchId),
  offerIds: stores.flatMap((store) => store.offers.map((offer) => offer.id)),
  dealImageIds: stores.flatMap((store) => store.offers.map((offer) => offer.imageId)),
  mediaIds: stores.flatMap((store) => [
    store.logoMediaId,
    store.coverMediaId,
    ...store.offers.map((offer) => offer.mediaId),
  ]),
  storeSlugs: stores.map((store) => store.slug),
};

export const expectedCounts = {
  merchantUsers: 1,
  merchantUserStores: stores.length,
  stores: stores.length,
  branches: stores.length,
  deals: ownership.offerIds.length,
  dealImages: ownership.dealImageIds.length,
  mediaAssets: ownership.mediaIds.length,
};

/** Uses the UTC calendar date at load time; all offers remain active for the documented offsets. */
export function activeDateWindow(now = new Date()) {
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const toDate = (value) => value.toISOString().slice(0, 10);
  return {
    startDate: toDate(new Date(today.getTime() - 24 * 60 * 60 * 1000)),
    endDateFor: (offsetDays) => toDate(new Date(today.getTime() + offsetDays * 24 * 60 * 60 * 1000)),
  };
}
