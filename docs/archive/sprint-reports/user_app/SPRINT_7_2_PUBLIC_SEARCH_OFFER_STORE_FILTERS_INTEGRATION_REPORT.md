# Sprint 7.2 - Public Search + Offer/Store Filters Integration

## 1. Overall Status

Status: **PASS - CODE PATCH READY FOR MANUAL VERIFICATION**

This sprint replaces the User App's mock/visual search and filter surfaces with real public API calls for offers and stores, while preserving existing public browsing flows.

## 2. Files Changed

- `apps/user_app/lib/core/api/public_api_service.dart`
- `apps/user_app/lib/features/deals/deals_list_screen.dart`
- `apps/user_app/lib/features/stores/stores_list_screen.dart`
- `apps/user_app/lib/features/search/search_screen.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_2_PUBLIC_SEARCH_OFFER_STORE_FILTERS_INTEGRATION_REPORT.md`

No backend, Merchant Panel, Admin Panel, database, package, or migration files were modified.

## 3. Public Query Contract Confirmed

Backend public offer query DTO supports:

- `q`
- `categoryId`
- `subcategoryId` in DTO, but service rejects it currently
- `storeId`
- `branchId`
- `cityId`
- `areaId`
- `sort`
- `page`
- `limit`

Backend public store query DTO supports:

- `q`
- `categoryId`
- `cityId`
- `areaId`
- `page`
- `limit`

Confirmed offer sort values:

- `latest`
- `ending_soon`
- `popular`

Confirmed subcategory status:

- DTO includes `subcategoryId`.
- `backend/src/public-api/public-api.service.ts` currently throws `BadRequestException` when `query.subcategoryId` is present.
- Flutter guardrail remains: `subcategoryId` is not sent to `/public/offers`.

## 4. Search Screen Changes

Before:

- Search screen used `mockDeals`, `mockStores`, and `mockCategories` as live-looking results.
- Sprint 7.1 displayed a demo notice.

After:

- Search screen calls real public APIs:
  - `_api.fetchOffers(q: query, limit: 20)`
  - `_api.fetchStores(q: query, limit: 20)`
- Search text is debounced by 450 ms.
- Search only runs for 2+ characters to match backend validation.
- Results render in clear Arabic sections:
  - `عروض`
  - `متاجر`
- Offer result tap opens the existing public offer detail flow.
- Store result tap opens existing store detail.
- Categories shown before typing now come from real `/categories`, not `mockCategories`.
- Demo notice was removed because search is now real.

## 5. Offers Tab Search/Filter Changes

Before:

- Offers tab loaded real offers initially.
- Search field was read-only/placeholder.
- Sort/filter chips only showed placeholder SnackBars.

After:

- Offers tab search field is functional.
- Search uses public `q`.
- Search is debounced by 450 ms.
- Category filter opens a real category picker using `/categories` and filters with `categoryId`.
- Supported sort chips call backend sort:
  - `الأحدث` -> `sort=latest`
  - `الأكثر شيوعاً` -> `sort=popular`
  - `ينتهي قريباً` -> `sort=ending_soon`
- Unsupported filters remain honest/deferred:
  - `قريب منك`
  - `الأعلى خصماً`
  - `المنطقة`
- Initial `/public/offers` load remains preserved.

## 6. Stores Tab Search/Filter Changes

Before:

- Stores tab loaded real stores initially.
- Search field was read-only/placeholder.
- Store filter chips only showed placeholder SnackBars.

After:

- Stores tab search field is functional.
- Search uses public store `q`.
- Search is debounced by 450 ms.
- Category filter opens a real category picker using `/categories` and filters stores with `categoryId`.
- City/area/location filters remain deferred because the UI does not yet have real `cityId`/`areaId` selection.
- Store detail navigation is preserved.

## 7. Category Flow Preservation

Preserved:

- Home category tap behavior still uses existing `categoryId` filtering.
- Offers tab category picker uses real category IDs.
- Stores tab category picker uses real category IDs.
- Search screen category suggestions use real categories only.

Not implemented:

- Subcategory UI.
- Public subcategory offer filtering.

## 8. Unsupported / Deferred Filters

Deferred with honest Arabic message:

- Nearby/location filters.
- Highest discount filter.
- Store "has offers", "featured", and "most followed" chips.
- City/area filters until real IDs are available in UI.

Message used:

- `هذا الفلتر غير متاح حالياً`

## 9. Subcategory Guardrail Status

Status: **PRESERVED**

`PublicApiService.fetchOffers` still accepts `subcategoryId` as a future parameter, but does not send it to `/public/offers`.

The report-confirmed reason:

- Backend public offers currently rejects `subcategoryId`.

## 10. Error / Empty / Loading Behavior

Search screen:

- Before typing: real categories and suggestions.
- Loading: `جاري البحث...`
- No results: clear empty state.
- Error: retryable backend error state.

Offers tab:

- Loading: `جاري تحميل العروض...`
- Empty: `لا توجد عروض حالياً.`
- Error: retryable backend error state.

Stores tab:

- Loading: `جاري تحميل المتاجر...`
- Empty: `لا توجد متاجر حالياً`
- Error: retryable backend error state.

## 11. Existing Public Browsing / Images Preserved

Preserved:

- Home public browsing.
- Home category filtering with `categoryId`.
- Offers tab initial real public offers.
- Offer detail bottom sheet.
- Public offer images.
- Store list initial real public stores.
- Store detail.
- Share sheet overflow fix.
- Placeholder/mocking honesty from Sprint 7.1.
- Merchant Panel link in menu.
- Arabic RTL.
- Android APK public browsing path using PC IP dart-define.

## 12. Known Limitations / TODOs

- Favorites remain a future sprint.
- OTP/user login remains a future sprint.
- Maps/location remain a future sprint.
- Native/provider share remains a future sprint.
- Suggested store backend integration remains a future sprint.
- Report issue backend integration remains a future sprint.
- Subcategory public filtering remains deferred until backend supports it.
- Merchant Panel mobile access remains a future sprint.
- iPhone physical testing remains pending.
- Production/staging domains remain pending.
- Explicit stale network request cancellation was not added; searches are debounced and latest UI state is updated when requests complete.

## 13. Commands Run

Read-only inspection commands only:

- `Get-Content` on the attached sprint brief.
- `Get-Content` on backend public query DTO/service.
- `Get-Content` on selected User App API and screen files.
- `rg` searches for public API usage, mock search usage, `subcategoryId`, and report existence.
- `Get-ChildItem` to check report existence.

No Flutter tests, builds, dev servers, APK builds, package installs, backend commands, Prisma commands, or destructive commands were run.

## 14. Manual Verification Steps

Start backend:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\backend"
npm.cmd run start:dev
```

Run User App in Chrome:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
flutter run -d chrome --dart-define=AFFARIO_API_BASE_URL=http://localhost:3000 --dart-define=AFFARIO_MERCHANT_PANEL_URL=http://localhost:3001
```

Optional Android APK verification:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
flutter clean
flutter pub get
flutter build apk --debug --dart-define=AFFARIO_API_BASE_URL=http://<PC_IP>:3000 --dart-define=AFFARIO_MERCHANT_PANEL_URL=http://<PC_IP>:3001
```

Manual checks:

- User App starts normally.
- Home still loads public data.
- Home category filtering still works.
- Offers tab initially loads public offers.
- Offers tab search returns real backend-matching offers.
- Offers tab category filter uses real categories.
- Offers tab supported sort chips work.
- Unsupported offer filters show a clear deferred message.
- Search screen no longer shows mock result fixtures as live data.
- Search screen returns real offers/stores from public APIs.
- Store search returns real stores.
- Store category filter uses real categories.
- Store detail navigation still works.
- Offer detail navigation still works.
- Public offer images still display.
- No `subcategoryId` is sent to public offers.

## 15. Scope Compliance

Confirmed:

- Backend was not modified.
- Merchant Panel was not modified.
- Admin Panel was not modified.
- Database schema/migrations were not modified.
- No packages were added.
- No favorites were implemented.
- No OTP/user login was implemented.
- No maps/location integration was implemented.
- No native/provider share integration was implemented.
- No suggested-store/report backend integration was implemented.
- No destructive command was used.
- Product spelling remains **Affario**.

## 16. Recommended Next Sprint

Recommended next sprint: **Sprint 7.3 - Category/Subcategory Alignment**

Rationale:

- Public search and core offer/store filters are now wired.
- The largest remaining contract mismatch is subcategory filtering: Flutter can conceptually model it, but backend public offers currently rejects `subcategoryId`.

