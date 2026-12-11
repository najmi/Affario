# Sprint 5.1B Hotfix - Arabic, Stores, and Home Report

## Overall status

PASS.

The Flutter-side Arabic mojibake and Home/Stores loading issues were fixed
without backend, database, Merchant Panel, Admin Panel, or UI redesign changes.

## Files changed

- `lib/core/api/api_client.dart`
- `lib/core/api/public_browsing_adapters.dart`
- `lib/features/home/home_screen.dart`
- `lib/features/stores/stores_list_screen.dart`
- `lib/features/stores/store_details_screen.dart`
- `lib/features/deals/deal_details_sheet.dart`
- `SPRINT_5_1B_HOTFIX_ARABIC_STORES_HOME_REPORT.md`

## Root cause

- Incorrect decoding: `ApiClient` parsed `response.body`, which can decode
  using a non-UTF-8 charset when the response header does not explicitly provide
  one. It now decodes `response.bodyBytes` with `utf8.decode(...)`.
- Corrupted fallback/local strings: Sprint 5.1B introduced or preserved several
  mojibake UI literals in Home, Stores, store detail, offer detail fallback, and
  adapter fallback text. These were replaced with readable Arabic.
- Response shape mismatch: not found. `fetchStores()` already returns
  `PaginatedResult<PublicStoreSummary>` and Stores now reads
  `response.data.items`.

Backend Arabic was not the cause. The confirmed backend responses already return
correct UTF-8 Arabic.

## Fix summary

- Stores page reads `/public/stores` from `data.items`.
- Empty Stores state now shows `لا توجد متاجر حالياً`.
- Store request failure shows `تعذر تحميل البيانات، حاول لاحقاً`.
- Home category filtering continues to call `fetchOffers(categoryId: ...)`,
  matching the existing public API service/backend parameter.
- Valid empty offer results show `لا توجد عروض حالياً`.
- Banner fallback remains 5 slides, swipeable, auto-rotating, with readable
  Arabic fallback text.
- Offer detail and store detail placeholders were cleaned of mojibake text.

## Public API methods affected

- `fetchHome()`
- `fetchOffers(categoryId: ...)`
- `fetchOfferDetail(id)`
- `fetchStores()`
- `fetchStoreDetail(id)`

## Verification

- `flutter pub get`: PASS
- `flutter analyze`: PASS
- `flutter test`: PASS, 4 tests
- Chrome smoke: not run in this hotfix pass
- Mojibake scan for affected files: PASS
- Affario spelling scan: PASS

## Scope compliance

- No redesign: PASS
- No backend changes: PASS
- No database changes: PASS
- No Merchant/Admin Panel changes: PASS
- No OTP/login/favorites implemented: PASS
- No real share/WhatsApp/phone/maps implemented: PASS
- Bottom navigation unchanged: PASS
- Affario spelling preserved: PASS

## Known gaps

- Chrome/APK smoke should be rerun by the user against the running local backend.
- Search field wiring remains deferred from Sprint 5.1B.

## Final recommendation

ACCEPT Sprint 5.1B hotfix after Chrome/APK smoke confirms Home and Stores load
with readable Arabic from the running backend.
