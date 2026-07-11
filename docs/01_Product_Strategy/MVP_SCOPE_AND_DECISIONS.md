# MVP Scope & Product Decisions

## Must Have

### User App
- فتح التطبيق بدون تسجيل.
- اختيار الموقع أو المنطقة يدوياً.
- الصفحة الرئيسية حسب التصميم المعتمد.
- العروض.
- المتاجر.
- تفاصيل العرض كـ Bottom Sheet حسب التصميم المعتمد.
- صفحة المتجر حسب التصميم المعتمد.
- البحث.
- الفئات.
- المفضلة.
- تسجيل رقم الهاتف + OTP عند الحاجة.
- مشاركة العرض.
- واتساب / اتصال / اتجاهات.
- الإبلاغ عن مشكلة في العرض.
- اقترح متجر مع تخزينه في DB كـ StoreRequest.

### Smart Layer
- Daily Intent Prompts.
- Seasonal Campaigns بنسخة بسيطة.
- Hidden Timing Campaigns بدون تسمية مباشرة للمستخدم.
- Smart Search Suggestions.
- Area Fallback.
- Badges: جديد، مميز، ينتهي قريباً، قريب منك.

### Merchant Web Panel
- دخول التاجر.
- عرض بيانات المتجر.
- إضافة عرض.
- تعديل عرض.
- إيقاف عرض.
- حالة العرض.
- إحصائيات بسيطة.

### Super Admin Panel
- إدارة المتاجر.
- مراجعة العروض.
- Store Requests.
- Campaign Calendar.
- Banners.
- Categories.
- Areas.
- Reports.
- Basic Analytics.

## Should Have

- Recently Viewed.
- متابعة الفئات.
- متابعة المناطق.
- Public Web Page لكل عرض.
- Store Completeness Score.
- Merchant Seasonal Suggestions.
- Duplicate Detection متقدم لـ StoreRequest.
- إشعار المستخدم عند إضافة متجر اقترحه.

## Later

- دفع إلكتروني.
- كاش باك.
- نقاط ولاء.
- كوبون QR.
- تقييمات ومراجعات.
- محادثة داخل التطبيق.
- مقارنة أسعار متقدمة.
- Shopping List.
- AI Recommendations.
- POS integration.

## Product Decisions

| القرار | الاختيار |
|---|---|
| التسجيل | غير إجباري |
| تسجيل المستخدم | رقم هاتف + OTP |
| العرض | معلوماتي مع تواصل واتجاهات |
| الدفع | خارج MVP |
| الكوبونات | خارج MVP |
| اللوحات | Merchant Panel وAdmin Panel منفصلتان |
| دخول التاجر | من تطبيق المستخدم عبر Web Panel |
| Store Request | يحفظ في DB ويمكن تحويله إلى Store Draft |
| بداية الشهر | Trigger داخلي فقط ولا يظهر للمستخدم |
| الشاشات المعتمدة | Home, Store Details, Deal Details |
