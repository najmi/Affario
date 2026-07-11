export type DealStatus =
  | "مسودة"
  | "بانتظار المراجعة"
  | "منشور"
  | "مرفوض"
  | "ينتهي قريباً"
  | "منتهي"
  | "موقوف";

export const merchantStore = {
  name: "قهوة المساء",
  status: "نشط",
  category: "مقاهي",
  city: "طرابلس",
  area: "قرقارش",
  completion: 70,
};

export const merchantCategories = [
  "مقاهي",
  "مطاعم",
  "سوبرماركت",
  "صيدليات",
  "ملابس",
  "إلكترونيات",
];

export const merchantCities = ["طرابلس"];

export const merchantAreas = [
  "بن عاشور",
  "قرقارش",
  "حي الأندلس",
  "عين زارة",
  "تاجوراء",
  "سوق الجمعة",
];

export const discountTypes = [
  "خصم نسبة",
  "سعر قبل / بعد",
  "قيمة خصم ثابتة",
  "عرض محدود الكمية",
  "اشتر واحد والثاني مجاناً",
];

export const mockBranches = [
  {
    name: "الفرع الرئيسي",
    area: "بن عاشور",
    address: "شارع بن عاشور الرئيسي",
  },
  {
    name: "فرع قرقارش",
    area: "قرقارش",
    address: "قرب الطريق الساحلي",
  },
  {
    name: "فرع عين زارة",
    area: "عين زارة",
    address: "شارع الخدمات",
  },
];

export const mockDeals = [
  {
    id: "deal-001",
    title: "خصم على قهوة اليوم",
    status: "منشور" as DealStatus,
    expiry: "2026-06-28",
    views: 1240,
    whatsappClicks: 86,
    calls: 22,
    directions: 41,
    branch: "فرع قرقارش",
  },
  {
    id: "deal-002",
    title: "عرض نهاية الأسبوع",
    status: "بانتظار المراجعة" as DealStatus,
    expiry: "2026-07-02",
    views: 0,
    whatsappClicks: 0,
    calls: 0,
    directions: 0,
    branch: "الفرع الرئيسي - بن عاشور",
  },
  {
    id: "deal-003",
    title: "افتتاح الفرع الجديد",
    status: "مرفوض" as DealStatus,
    expiry: "2026-06-25",
    views: 210,
    whatsappClicks: 12,
    calls: 4,
    directions: 9,
    branch: "فرع عين زارة",
  },
  {
    id: "deal-004",
    title: "مسودة عرض موسمي",
    status: "مسودة" as DealStatus,
    expiry: "2026-07-10",
    views: 0,
    whatsappClicks: 0,
    calls: 0,
    directions: 0,
    branch: "كل الفروع",
  },
  {
    id: "deal-005",
    title: "عرض منتهي على الحلويات",
    status: "منتهي" as DealStatus,
    expiry: "2026-06-10",
    views: 780,
    whatsappClicks: 55,
    calls: 18,
    directions: 31,
    branch: "فرع قرقارش",
  },
];

export const statusTabs: Array<"الكل" | DealStatus> = [
  "الكل",
  "مسودة",
  "بانتظار المراجعة",
  "منشور",
  "مرفوض",
  "ينتهي قريباً",
  "منتهي",
  "موقوف",
];

export const offerTemplates = [
  {
    title: "خصم نسبة",
    example: "مثال: خصم 30% على الأحذية",
  },
  {
    title: "سعر قبل / بعد",
    example: "مثال: كان 150 د.ل، الآن 99 د.ل",
  },
  {
    title: "عرض نهاية الأسبوع",
    example: "مثال: خصم خاص من الخميس إلى السبت",
  },
  {
    title: "عرض موسمي",
    example: "مثال: عروض العودة للمدارس أو رمضان",
  },
  {
    title: "عرض محدود الكمية",
    example: "مثال: العرض متاح لأول 50 زبون",
  },
  {
    title: "اشتر واحد والثاني مجاناً",
    example: "مثال: اشترِ قطعة واحصل على الثانية مجاناً",
  },
  {
    title: "افتتاح / فرع جديد",
    example: "مثال: عرض خاص بمناسبة افتتاح فرع جديد",
  },
];

export const summaryMetrics = [
  { label: "العروض النشطة", value: "3" },
  { label: "بانتظار المراجعة", value: "1" },
  { label: "عروض تنتهي قريباً", value: "2" },
  { label: "مشاهدات العروض", value: "2,230" },
  { label: "ضغطات واتساب", value: "153" },
  { label: "ضغطات الاتصال", value: "44" },
  { label: "ضغطات الموقع", value: "81" },
];

export const analyticsMetrics = [
  { label: "المشاهدات", value: "2,230" },
  { label: "الحفظ", value: "314" },
  { label: "المشاركات", value: "122" },
  { label: "ضغطات واتساب", value: "153" },
  { label: "ضغطات الاتصال", value: "44" },
  { label: "ضغطات الموقع", value: "81" },
];
