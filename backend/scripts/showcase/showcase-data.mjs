export const SHOWCASE_PREFIX = '00000000-0000-4000-9729-';
export const OWNER_ID = `${SHOWCASE_PREFIX}000000000001`;
export const cityId = '00000000-0000-4000-8003-000000000001';

const ids = {
  cafe: '00000000-0000-4000-8002-000000000001',
  restaurant: '00000000-0000-4000-8002-000000000005',
  fashion: '00000000-0000-4000-8002-000000000008',
  grocery: '00000000-0000-4000-8002-000000000002',
};

export const stores = [
  {
    id: `${SHOWCASE_PREFIX}000000000101`, slug: 'cafe_rawq', nameAr: 'مقهى رَوق', categoryId: ids.cafe,
    areaId: '00000000-0000-4000-8004-000000000001', address: 'شارع رئيسي، حي الأندلس، طرابلس', phone: '0917000001', whatsapp: '218917000001',
    description: 'قهوة مختصة وجلسات هادئة في طرابلس.', offers: [
      ['قهوة اليوم مع كرواسون', 'قهوة مختصة مع كرواسون طازج.', 18, 13, 3],
      ['خصم على المشروبات الباردة', 'أي مشروب بارد من قائمة الصيف.', 15, 11, 9],
      ['جلسة قهوة لشخصين', 'قهوة وحلوى صغيرة لشخصين.', 42, 32, 14],
    ],
  },
  {
    id: `${SHOWCASE_PREFIX}000000000102`, slug: 'bait_almathaq', nameAr: 'بيت المذاق', categoryId: ids.restaurant,
    areaId: '00000000-0000-4000-8004-000000000002', address: 'شارع رئيسي، قرقارش، طرابلس', phone: '0917000002', whatsapp: '218917000002',
    description: 'وجبات ليبية وعربية بطعم منزلي.', offers: [
      ['طبق مشاوي مشكل', 'طبق مشاوي طازج لشخص واحد.', 48, 36, 11],
      ['عشاء نهاية الأسبوع', 'اختيار من قائمة العشاء.', 65, 49, 16],
    ],
  },
  {
    id: `${SHOWCASE_PREFIX}000000000105`, slug: 'lamsat_anaqa', nameAr: 'لمسة أناقة', categoryId: ids.fashion,
    areaId: '00000000-0000-4000-8004-000000000005', address: 'شارع رئيسي، النوفليين، طرابلس', phone: '0917000005', whatsapp: '218917000005',
    description: 'اختيارات أنيقة للملابس والإكسسوارات.', offers: [
      ['خصم على العباءات', 'تشكيلة مختارة من العباءات.', 180, 135, 3],
    ],
  },
  {
    id: `${SHOWCASE_PREFIX}000000000108`, slug: 'sallat_albait', nameAr: 'سلة البيت', categoryId: ids.grocery,
    areaId: '00000000-0000-4000-8004-000000000008', address: 'شارع رئيسي، تاجوراء، طرابلس', phone: '0917000008', whatsapp: '218917000008',
    description: 'احتياجات يومية مختارة للبيت.', offers: [
      ['عرض خضار وفواكه', 'سلة موسمية طازجة.', 50, 39, 7],
      ['مستلزمات الضيافة', 'طماطم طازجة لاستخدامات البيت اليومية.', 62, 48, 14],
    ],
  },
].map((store, storeIndex) => ({
  ...store,
  branchId: `${SHOWCASE_PREFIX}${String(201 + storeIndex).padStart(12, '0')}`,
  logoPath: `backend/showcase_media/${store.slug}/logo.webp`, coverPath: `backend/showcase_media/${store.slug}/cover.webp`,
  offers: store.offers.map((offer, offerIndex) => ({
    id: `${SHOWCASE_PREFIX}${String(401 + [0, 3, 6, 9][storeIndex] + offerIndex).padStart(12, '0')}`,
    imageId: `${SHOWCASE_PREFIX}${String(501 + [0, 3, 6, 9][storeIndex] + offerIndex).padStart(12, '0')}`,
    title: offer[0], description: offer[1], priceBefore: offer[2], priceAfter: offer[3], endsOffsetDays: offer[4],
    imagePath: `backend/showcase_media/${store.slug}/offers/offer_${String(offerIndex === 0 && store.slug === 'bait_almathaq' ? 2 : offerIndex === 1 && store.slug === 'bait_almathaq' ? 3 : offerIndex === 0 && store.slug === 'sallat_albait' ? 2 : offerIndex === 1 && store.slug === 'sallat_albait' ? 3 : offerIndex + 1).padStart(2, '0')}.webp`,
  })),
}));

export const includedAssetPaths = stores.flatMap((store) => [store.logoPath, store.coverPath, ...store.offers.map((offer) => offer.imagePath)]);
