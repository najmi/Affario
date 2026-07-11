import 'mock_models.dart';

// Local demo/fallback fixtures only. Real public browsing data comes through
// PublicApiService and is adapted into the same view-model classes.
const mockCategories = <MockCategory>[
  MockCategory(name: 'مقاهي', icon: 'coffee', colorValue: 0xFF155EEF),
  MockCategory(name: 'سوبرماركت', icon: 'cart', colorValue: 0xFF10B981),
  MockCategory(name: 'مطاعم', icon: 'restaurant', colorValue: 0xFFE11D48),
  MockCategory(name: 'صيدليات', icon: 'pharmacy', colorValue: 0xFFF5B700),
];

const mockAreas = <MockArea>[
  MockArea(name: 'بن عاشور', city: 'طرابلس'),
  MockArea(name: 'قرقارش', city: 'طرابلس'),
  MockArea(name: 'حي الأندلس', city: 'طرابلس'),
  MockArea(name: 'زاوية الدهماني', city: 'طرابلس'),
];

const mockStores = <MockStore>[
  MockStore(
    id: 'store-city-market',
    name: 'متجر المدينة',
    category: 'سوبرماركت',
    area: 'بن عاشور',
    branches: 3,
    hasActiveDeals: true,
  ),
  MockStore(
    id: 'store-evening-coffee',
    name: 'قهوة المساء',
    category: 'مقاهي',
    area: 'قرقارش',
    branches: 1,
    hasActiveDeals: true,
  ),
  MockStore(
    id: 'store-salam-pharmacy',
    name: 'صيدلية السلام',
    category: 'صيدليات',
    area: 'حي الأندلس',
    branches: 2,
    hasActiveDeals: false,
  ),
];

const mockDeals = <MockDeal>[
  MockDeal(
    id: 'deal-coffee-today',
    title: 'خصم على قهوة اليوم',
    storeName: 'قهوة المساء',
    category: 'مقاهي',
    area: 'قرقارش',
    discountLabel: '30%',
    endsIn: 'ينتهي خلال يومين',
    availabilityNote: 'بيانات تجريبية تظهر فقط عند عدم توفر بيانات حية.',
  ),
  MockDeal(
    id: 'deal-weekly-basket',
    title: 'سلة مشتريات الأسبوع',
    storeName: 'متجر المدينة',
    category: 'سوبرماركت',
    area: 'بن عاشور',
    discountLabel: '15%',
    endsIn: 'ينتهي اليوم',
    availabilityNote: 'بيانات تجريبية تظهر فقط عند عدم توفر بيانات حية.',
  ),
  MockDeal(
    id: 'deal-daily-care',
    title: 'عرض العناية اليومية',
    storeName: 'صيدلية السلام',
    category: 'صيدليات',
    area: 'حي الأندلس',
    discountLabel: '20%',
    endsIn: 'ينتهي خلال 4 أيام',
    availabilityNote: 'بيانات تجريبية تظهر فقط عند عدم توفر بيانات حية.',
  ),
];
