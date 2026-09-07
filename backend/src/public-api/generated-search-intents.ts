// GENERATED FROM shared/search_intents.json. DO NOT EDIT.
export interface SearchIntentDefinition { key: string; slug: string; forcing: readonly string[]; expand: readonly string[]; contextual?: readonly string[]; nonForcing?: readonly string[]; }
export const searchIntentDefinitions: readonly SearchIntentDefinition[] = [
  {
    "key": "cafes",
    "slug": "cafes",
    "forcing": [
      "قهوة",
      "قهوه",
      "مقهى",
      "مقاهي",
      "كوفي",
      "كافيه",
      "كافيهات",
      "كافية",
      "coffee",
      "cafe",
      "latte",
      "لاتيه",
      "لاتي",
      "كابتشينو",
      "اسبريسو",
      "إسبريسو",
      "موكا"
    ],
    "contextual": [
      "كافي"
    ],
    "expand": [
      "قهوة",
      "قهوه",
      "كوفي",
      "كافيه",
      "كافي",
      "مقهى",
      "مقاهي",
      "coffee",
      "cafe",
      "cofee",
      "كافيهات",
      "لاتيه",
      "لاتي"
    ]
  },
  {
    "key": "restaurants",
    "slug": "restaurants",
    "forcing": [
      "مطعم",
      "مطاعم",
      "أكل",
      "اكل",
      "وجبات",
      "restaurant",
      "restaurants",
      "food",
      "شاورما",
      "برجر",
      "برغر",
      "بيتزا",
      "مشاوي",
      "كباب",
      "سندويتش",
      "ساندويتش",
      "burger",
      "pizza"
    ],
    "expand": [
      "مطعم",
      "مطاعم",
      "مطعهم",
      "restaurant",
      "restaurants",
      "اكل",
      "أكل",
      "ماكولات",
      "مأكولات",
      "وجبات",
      "شاورما",
      "برجر",
      "برغر",
      "burger",
      "بيتزا",
      "pizza",
      "مشاوي",
      "كباب",
      "سندويتش",
      "ساندويتش"
    ]
  },
  {
    "key": "daily_shopping",
    "slug": "daily-shopping",
    "forcing": [
      "تسوق يومي",
      "بقالة",
      "سوبرماركت",
      "سوبر ماركت",
      "ماركت",
      "مواد غذائية",
      "تموين",
      "منظفات",
      "daily",
      "shopping",
      "market",
      "grocery"
    ],
    "expand": [
      "تسوق",
      "تسوق يومي",
      "سوبر",
      "سوبرماركت",
      "سوبر ماركت",
      "مواد غذائية",
      "بقالة",
      "بقاله",
      "تموين",
      "منظفات",
      "grocery",
      "market"
    ]
  },
  {
    "key": "health_pharmacy",
    "slug": "health-pharmacy",
    "forcing": [
      "صيدلية",
      "صيدليات",
      "دواء",
      "أدوية",
      "ادوية",
      "فيتامين",
      "فيتامينات",
      "مستلزمات طبية",
      "health",
      "pharmacy",
      "pill"
    ],
    "expand": [
      "صيدلية",
      "صيدليات",
      "pharmacy",
      "دواء",
      "ادوية",
      "أدوية",
      "فيتامين",
      "فيتامينات",
      "مستلزمات طبية"
    ]
  },
  {
    "key": "stationery_office",
    "slug": "stationery-office",
    "forcing": [
      "قرطاسية",
      "مكتبة",
      "مكتبات",
      "مكتب",
      "أدوات مكتبية",
      "ادوات مكتبية",
      "دفاتر",
      "أقلام",
      "طباعة",
      "stationery",
      "office"
    ],
    "expand": [
      "قرطاسية",
      "مكتبة",
      "مكتبات",
      "ادوات مكتبية",
      "أدوات مكتبية",
      "دفاتر",
      "أقلام",
      "طباعة",
      "stationery",
      "office"
    ]
  },
  {
    "key": "beauty_care",
    "slug": "beauty-care",
    "forcing": [
      "جمال",
      "مكياج",
      "عطور",
      "صالون",
      "تجميل",
      "beauty",
      "care",
      "skincare"
    ],
    "nonForcing": [
      "عناية"
    ],
    "expand": [
      "جمال",
      "عنايه",
      "عناية",
      "صالون",
      "تجميل",
      "مكياج",
      "عطور",
      "beauty",
      "care",
      "skincare"
    ]
  },
  {
    "key": "mother_baby",
    "slug": "mother-baby",
    "forcing": [
      "أم وطفل",
      "ام وطفل",
      "مواليد",
      "حفاضات",
      "رضاعة",
      "عربة أطفال",
      "mother",
      "baby"
    ],
    "nonForcing": [
      "أطفال",
      "اطفال"
    ],
    "expand": [
      "ام وطفل",
      "أم وطفل",
      "اطفال",
      "أطفال",
      "مستلزمات اطفال",
      "مستلزمات أطفال",
      "مواليد",
      "حفاضات",
      "رضاعة",
      "عربة أطفال",
      "baby",
      "mother"
    ]
  },
  {
    "key": "bakery_sweets",
    "slug": "bakery-sweets",
    "forcing": [
      "حلويات",
      "مخبز",
      "مخابز",
      "مخبوزات",
      "كيك",
      "معجنات",
      "bakery",
      "sweets",
      "cake"
    ],
    "expand": [
      "حلويات",
      "مخبز",
      "مخابز",
      "مخبوزات",
      "كيك",
      "معجنات",
      "bakery",
      "sweets",
      "cake"
    ]
  },
  {
    "key": "fashion",
    "slug": "fashion",
    "forcing": [
      "ملابس",
      "أزياء",
      "ازياء",
      "موضة",
      "حقائب",
      "اكسسوارات",
      "إكسسوارات",
      "أناقة",
      "اناقه",
      "أحذية",
      "احذية",
      "شنط",
      "رجالي",
      "نسائي",
      "فساتين",
      "clothes",
      "fashion",
      "shoes"
    ],
    "nonForcing": [
      "أطفال",
      "اطفال"
    ],
    "expand": [
      "ملابس",
      "ازياء",
      "أزياء",
      "أحذية",
      "احذية",
      "shoes",
      "fashion",
      "clothes",
      "رجالي",
      "نسائي",
      "فساتين",
      "شنط"
    ]
  },
  {
    "key": "electronics",
    "slug": "electronics",
    "forcing": [
      "إلكترونيات",
      "الكترونيات",
      "سماعات",
      "تلفزيون",
      "شاشات",
      "electronics",
      "headphones",
      "tv"
    ],
    "expand": [
      "الكترونيات",
      "إلكترونيات",
      "سماعات",
      "تلفزيون",
      "شاشات",
      "electronics",
      "headphones",
      "tv",
      "جوال",
      "mobile"
    ]
  },
  {
    "key": "mobile_computer",
    "slug": "mobile-computer",
    "forcing": [
      "موبايل",
      "جوال",
      "هاتف",
      "تلفون",
      "تليفون",
      "ايفون",
      "آيفون",
      "سامسونج",
      "كمبيوتر",
      "لابتوب",
      "لاب توب",
      "mobile",
      "phone",
      "computer",
      "laptop"
    ],
    "expand": [
      "موبايل",
      "جوال",
      "هاتف",
      "تلفون",
      "تليفون",
      "ايفون",
      "آيفون",
      "سامسونج",
      "كمبيوتر",
      "لابتوب",
      "لاب توب",
      "mobile",
      "إلكترونيات",
      "electronics",
      "phone",
      "computer",
      "laptop"
    ]
  },
  {
    "key": "home_appliances",
    "slug": "home-appliances",
    "forcing": [
      "أجهزة منزلية",
      "اجهزة منزلية",
      "غسالة",
      "ثلاجة",
      "فرن",
      "مكيف",
      "appliances"
    ],
    "expand": [
      "أجهزة منزلية",
      "اجهزة منزلية",
      "غسالة",
      "ثلاجة",
      "فرن",
      "مكيف",
      "appliances"
    ]
  },
  {
    "key": "home",
    "slug": "home",
    "forcing": [
      "منزل",
      "أثاث",
      "اثاث",
      "ديكور",
      "مفروشات",
      "أدوات منزلية",
      "furniture",
      "home"
    ],
    "nonForcing": [
      "بيت"
    ],
    "expand": [
      "بيت",
      "منزل",
      "أثاث",
      "اثاث",
      "ديكور",
      "مفروشات",
      "أدوات منزلية",
      "furniture",
      "home"
    ]
  },
  {
    "key": "services",
    "slug": "services",
    "forcing": [
      "صيانة",
      "تنظيف",
      "توصيل",
      "maintenance",
      "service",
      "services"
    ],
    "nonForcing": [
      "خدمة",
      "خدمات"
    ],
    "expand": [
      "خدمة",
      "خدمات",
      "صيانة",
      "تنظيف",
      "توصيل",
      "maintenance",
      "service",
      "services"
    ]
  },
  {
    "key": "cars",
    "slug": "cars",
    "forcing": [
      "سيارة",
      "سيارات",
      "زيوت",
      "إطارات",
      "اطارات",
      "بطارية",
      "غسيل سيارات",
      "car",
      "auto"
    ],
    "expand": [
      "سيارة",
      "سيارات",
      "زيوت",
      "إطارات",
      "اطارات",
      "بطارية",
      "غسيل سيارات",
      "car",
      "auto"
    ]
  },
  {
    "key": "fitness",
    "slug": "fitness",
    "forcing": [
      "لياقة",
      "جيم",
      "نادي",
      "كرة قدم",
      "sport",
      "fitness",
      "gym",
      "football"
    ],
    "nonForcing": [
      "رياضة"
    ],
    "expand": [
      "رياضة",
      "رياضي",
      "لياقة",
      "جيم",
      "نادي",
      "كرة قدم",
      "football",
      "sport",
      "fitness",
      "gym"
    ]
  },
  {
    "key": "entertainment",
    "slug": "entertainment",
    "forcing": [
      "ترفيه",
      "تجارب",
      "ألعاب",
      "العاب",
      "سينما",
      "فعاليات",
      "entertainment"
    ],
    "expand": [
      "ترفيه",
      "تجارب",
      "ألعاب",
      "العاب",
      "سينما",
      "فعاليات",
      "entertainment"
    ]
  },
  {
    "key": "education",
    "slug": "education",
    "forcing": [
      "تعليم",
      "دورة",
      "دورات",
      "كورس",
      "مدرسة",
      "تدريب",
      "courses",
      "course",
      "training"
    ],
    "expand": [
      "تعليم",
      "دورة",
      "دورات",
      "كورس",
      "مدرسة",
      "تدريب",
      "courses",
      "course",
      "training"
    ]
  },
  {
    "key": "pets",
    "slug": "pets",
    "forcing": [
      "حيوانات",
      "أليفة",
      "اليفة",
      "قطط",
      "كلاب",
      "طعام حيوانات",
      "pets"
    ],
    "expand": [
      "حيوانات",
      "أليفة",
      "اليفة",
      "قطط",
      "كلاب",
      "طعام حيوانات",
      "pets"
    ]
  }
] as const;
export const backendOnlyMultiCategoryAliases: Readonly<Record<string, readonly string[]>> = {
  "عصير": [
    "cafes",
    "restaurants"
  ],
  "عصائر": [
    "cafes",
    "restaurants"
  ],
  "juice": [
    "cafes",
    "restaurants"
  ],
  "مشروبات": [
    "cafes",
    "restaurants"
  ],
  "كريب": [
    "bakery_sweets",
    "cafes",
    "restaurants"
  ],
  "crepe": [
    "bakery_sweets",
    "cafes",
    "restaurants"
  ]
} as const;
export const backendOnlyExactAliases: Readonly<Record<string, readonly string[]>> = {
  "طرابلس": [
    "طرابلس",
    "tripoli"
  ],
  "tripoli": [
    "طرابلس",
    "tripoli"
  ]
} as const;
