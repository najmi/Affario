# Sprint 7.23-Fix - Pilot Seed Category Accuracy + Filter Consistency

## Overall Status

**PASS WITH FLUTTER TOOLING TIMEOUT**

The pilot seed category accuracy issue was fixed without changing backend API contracts, database schema, app design, dependencies, or panel code.

## Files Changed

- `backend/prisma/seed.ts`
- `apps/user_app/lib/core/models/category_display_config.dart`
- `docs/archive/sprint-reports/docs/SPRINT_7_23_FIX_SEED_CATEGORY_ACCURACY_REPORT.md`

## Root Cause

The issue was a combination of:

- seed data using broad backend category buckets for many unrelated pilot stores/offers
- multiple approved User App display categories resolving to the same backend bucket category ID
- older mojibake/legacy category strings still present in the category display mapping and pilot seed block

The public APIs already filter by `categoryId`, so the backend API contract was not the problem.

## Fix Summary

### Seed Data

The seed now enforces approved category rows with stable IDs and then applies an idempotent correction layer for the Sprint 7.23 pilot data.

Corrected stores are assigned to exact approved categories:

- `كافيه لمة`, `قهوة شارع` -> `مقاهي`
- `مطعم لقمة`, `بيت البرجر` -> `مطاعم`
- `ماركت العائلة`, `سوبر الخير` -> `تسوق يومي`
- `صيدلية الشفاء`, `صيدلية المدينة` -> `صحة وصيدليات`
- `لمسة جمال` -> `جمال وعناية`
- `مخبز روز`, `حلويات دار السكر` -> `حلويات ومخابز`
- `ستايل هاوس`, `أناقة بلس` -> `ملابس وأناقة`
- `موبايل بلس` -> `موبايل وكمبيوتر`
- `تكنو زون` -> `إلكترونيات`
- `بيتك للأجهزة` -> `أجهزة منزلية`
- `ديكور بلس` -> `للبيت`
- `خدمات بلس` -> `خدمات`
- `كار كير` -> `سيارات`
- `نادي باور` -> `رياضة ولياقة`
- `أكاديمية مهارة` -> `تعليم ودورات`
- `بيت الحيوانات` -> `حيوانات أليفة`

Pilot offers are now structured with an explicit store assignment instead of relying on misleading round-robin category inheritance. Each offer uses the category of its logical store.

### User App Mapping

`category_display_config.dart` now:

- uses real UTF-8 Arabic labels instead of mojibake strings
- removes legacy labels from visible/user-facing aliases
- prefers exact backend category matches before broad bucket fallback
- prevents duplicate filter options that resolve to the same backend category ID

## Categories Covered After Fix

The seed now includes the approved display categories:

- مقاهي
- مطاعم
- تسوق يومي
- صحة وصيدليات
- جمال وعناية
- حلويات ومخابز
- ملابس وأناقة
- إلكترونيات
- موبايل وكمبيوتر
- أجهزة منزلية
- للبيت
- خدمات
- سيارات
- رياضة ولياقة
- ترفيه وتجارب
- تعليم ودورات
- حيوانات أليفة

## Category Accuracy Confirmations

- `تسوق يومي` is limited to grocery/daily shopping stores/offers in the corrected pilot seed.
- Pharmacies map to `صحة وصيدليات`.
- Appliances map to `أجهزة منزلية`.
- Mobile/computer stores and offers map to `موبايل وكمبيوتر`.
- Fashion stores and offers map to `ملابس وأناقة`.
- Electronics stores/offers use `إلكترونيات`, not `تسوق يومي`.
- Cars, fitness, education, services, home/decor, and pets are no longer forced into generic shopping/service buckets.

## Category Filter Consistency

Because the backend public APIs already accept `categoryId`, exact filtering is now possible for the corrected pilot data after rerunning the seed.

The User App filter builder now selects exact approved category rows first. Bucket fallback remains only as a compatibility fallback for old/local databases that have not been reseeded yet.

Known limitation: older non-pilot fixtures that still reference historical category IDs may continue to appear under their updated category rows. This patch does not delete unrelated data or perform a destructive reset.

## Seed Idempotency

The fix is idempotent:

- stable category IDs are upserted
- stable pilot store IDs are upserted
- stable branch IDs are upserted
- stable pilot offer IDs are upserted
- no destructive reset or unrelated data deletion is required

Exact seed command:

```powershell
cd backend
npm.cmd run prisma:seed
```

## Verification Results

### Backend

- `npm.cmd run prisma:seed`: **PASS**
- `npm.cmd run build`: **PASS**
- `npm.cmd run test`: **PASS**

Backend test result:

- 4 test suites passed
- 7 tests passed

Non-blocking warning:

- Prisma still warns that `package.json#prisma` seed configuration is deprecated for Prisma 7. This is pre-existing maintenance work.

### Flutter

- `dart format lib/core/models/category_display_config.dart`: timed out
- `flutter analyze lib/core/models/category_display_config.dart`: timed out

Lightweight scans passed:

- no visible mojibake markers in touched seed/mapping files
- no visible legacy labels in touched seed/mapping files:
  - old combined shopping label
  - old combined restaurants/cafes label
  - old combined entertainment/services label

## Manual QA Checklist

1. Run the seed command.
2. Start backend.
3. Start User App.
4. Open Stores.
5. Filter Stores by `تسوق يومي`; confirm only grocery/daily shopping stores.
6. Filter Stores by `صحة وصيدليات`; confirm pharmacy/health stores.
7. Filter Stores by `أجهزة منزلية`; confirm appliances stores.
8. Filter Stores by `موبايل وكمبيوتر`; confirm mobile/computer stores.
9. Filter Stores by `ملابس وأناقة`; confirm fashion stores.
10. Open Offers.
11. Filter Offers by `صحة وصيدليات`; confirm pharmacy/health offers only.
12. Filter Offers by `أجهزة منزلية`; confirm appliance offers only.
13. Filter Offers by `موبايل وكمبيوتر`; confirm mobile/computer offers only.
14. Filter Offers by `ملابس وأناقة`; confirm fashion offers only.
15. Filter Offers by `تسوق يومي`; confirm daily shopping/grocery offers only.
16. Search `صيدلية`.
17. Search `موبايل`.
18. Search `غسالة`.
19. Search `ملابس`.
20. Search `قهوة`.
21. Search `برجر`.
22. Confirm no legacy labels are visible.
23. Confirm no mojibake/null/question-mark placeholders.
24. Confirm selected city persistence still works.
25. Confirm Home banner remains compact and rotates every 10 seconds.

## Scope Compliance

- No Merchant Panel changes
- No Admin Panel changes
- No Mini CPanel/Ops Console work
- No package additions
- No dependency updates
- No backend API contract changes
- No database schema changes
- No User App UI redesign
- No Android Gradle/signing/package changes
- No APK build
- No destructive reset commands
- Product spelling remains **Affario**

## Final Recommendation

Accept Sprint 7.23 after manual QA confirms store/offer category filters now return logical results with the reseeded local database.
