# Sprint 7.12-Fix — Home Feed, Refresh, City Search, and Location Regressions

## 1. Overall Status

PASS WITH MANUAL VERIFICATION REQUIRED.

The User App regressions found after Sprint 7.12 were fixed in scoped Flutter files only. Correct Home feed behavior was prioritized over the previous startup network optimization.

## 2. Files Changed

- `lib/features/home/home_screen.dart`
- `lib/features/deals/deals_list_screen.dart`
- `lib/features/search/search_screen.dart`
- `lib/features/location/location_screen.dart`
- `lib/core/utils/city_search_query.dart`
- `SPRINT_7_12_FIX_HOME_REFRESH_LOCATION_SEARCH_REGRESSIONS_REPORT.md`

## 3. Root Cause of Home One-Offer Regression

Sprint 7.12 changed Home startup to use only `/public/home` `featuredOffers` / `latestOffers` data. That endpoint can intentionally return a small home snippet, so Home and `الكل` became limited to one or a few offers instead of the full unfiltered public offers feed.

## 4. Home `الكل` Fix

Changed Home startup back to fetching the full unfiltered `/public/offers` feed alongside `/public/home`.

Current behavior:

- `/public/home` still supplies banners/categories/home metadata.
- `/public/offers` supplies the Home `الكل` offer list.
- Initial Home `الكل`, tapping `الكل`, and refreshing while `الكل` selected use the same logical unfiltered feed.
- Home cards, banner, category row, favorites, loading/error states, and refresh throttle were preserved.

## 5. Home Refresh Selected-Category Fix

Added `_refreshHome()` behavior:

- If `الكل` is selected, refresh reloads the unfiltered Home feed.
- If a real category is selected, refresh reloads that same category through `/public/offers?categoryId=...`.
- The selected category is not reset during pull-to-refresh.
- Category highlight is preserved.
- Refresh throttle is preserved.

## 6. City-Aware Search Behavior

Implemented.

Added:

- `lib/core/utils/city_search_query.dart`

How city detection works:

- Parses known Libyan city names from the query.
- Supports at least:
  - طرابلس
  - بنغازي / بنغازى
  - مصراتة
  - الزاوية
  - سبها
  - البيضاء
  - زليتن
  - الخمس
  - اجدابيا / أجدابيا
  - درنة
- Removes the detected city token from the backend search text.

Example:

- Input: `50% قهوة بنغازي`
- Backend search text: `50% قهوة`
- City constraint: `بنغازي`

How non-city results are excluded:

- Because the current User App does not have a city-name-to-cityId mapping, city filtering is applied client-side against returned offer/store display fields.
- If a city is detected, results must contain that city name or known city area hints.
- Tripoli includes common area hints such as قرقارش، حي الأندلس، بن عاشور، عين زارة، تاجوراء، سوق الجمعة.
- Benghazi results must contain Benghazi/Benghazi variant text to pass.

Applied to:

- Search screen.
- Offers screen search.

Preserved:

- `50%`
- `50`
- `قهوة`
- `مطاعم`
- search debounce

## 7. Location Screen City List Changes

Replaced the old read-only city field and static Tripoli area chips with explicit city selection.

Current behavior:

- User sees visible city chips:
  - طرابلس
  - بنغازي
  - مصراتة
  - الزاوية
  - سبها
- Selecting طرابلس shows Tripoli areas.
- Selecting بنغازي or another city without area data shows:
  - `سيتم إضافة مناطق هذه المدينة قريباً`
- Tripoli areas are no longer shown under Benghazi.
- No GPS or new permissions were added.
- No backend persistence was added.

## 8. What Was Not Changed

- Backend not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- Database/migrations not modified.
- No packages added.
- No app redesign.
- No new location/GPS permission.
- No backend city/area API integration.
- No favorites/auth/session behavior changed.
- No secure storage changes.
- No web storage changes.

## 9. Commands Run

- `Get-Content` inspections.
- `Select-String` inspections.
- `rg -n "Ø|Ù|â|\\?\\?\\?\\?\\?" ...` scoped to touched User App paths.

Not run:

- `flutter analyze`
- Flutter build/APK
- backend server
- database commands
- package install

No destructive commands were run.

## 10. Manual Verification Steps

1. Run:
   `flutter analyze`
2. Start backend.
3. Start User App Chrome.
4. Home:
   - verify multiple offers appear if multiple public offers exist.
   - tap `الكل`.
   - verify results remain consistent.
5. Home category refresh:
   - tap `مطاعم ومقاهي`.
   - pull-to-refresh.
   - verify selected category remains selected.
6. Offers/Search:
   - search `50%`
   - search `50`
   - search `قهوة`
   - search `50% قهوة بنغازي`
   - confirm non-Benghazi results do not appear.
7. Location:
   - open location screen.
   - choose طرابلس.
   - see Tripoli areas.
   - choose بنغازي.
   - verify city selection changes and Tripoli areas are not shown.
8. Favorites:
   - verify save/remove still works.
9. Login/logout:
   - verify still works.
10. Confirm no mojibake or raw errors.

## 11. Known Limitations

- City-aware search is client-side filtered because the User App does not yet have cityId mappings from a backend city/area API.
- If backend public offer/store responses do not include city/address/area text, a city-specific query may correctly show empty results rather than guessing.
- Location city/area data is local and temporary.
- Backend-driven city/area data should be added later.

## 12. Scope Confirmation

- Backend not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- No packages added.
- Secure storage preserved.
- Favorites parallel loading preserved.
- Refresh throttle preserved.
- No destructive commands used.
- Public browsing remains unauthenticated.
- Product spelling remains Affario.

## 13. Recommended Next Sprint

Recommended next sprint:

`Sprint 7.13 — User App Dependency Verification + Android Device Session QA`

Also recommended soon:

- Backend city/area public API and User App cityId mapping.
- Public offers/stores cityId filtering from selected/search city.
