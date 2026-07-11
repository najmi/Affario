# Sprint 5.1C - Home Featured Offers + Stores Loading Fix

## Overall status

PASS WITH VERIFICATION BLOCKER.

The targeted Home and Stores loading logic was patched. `flutter pub get`
passed, but `flutter analyze` and `flutter test` could not be completed because
the environment usage limit blocked further tool execution.

## Files changed

- `lib/core/api/api_client.dart`
- `lib/features/home/home_screen.dart`
- `lib/features/stores/stores_list_screen.dart`
- `SPRINT_5_1C_HOME_STORES_FIX_REPORT.md`

## Root cause

- Home was treating `/public/home` as all-or-nothing and showed the generic
  error when the Home request failed, even though offers could still be loaded
  through the existing public offers endpoint.
- Stores already read `fetchStores().data.items`, but had no fallback if the
  request failed in Flutter runtime despite the backend endpoint being valid.
- APK/emulator runtime can treat `localhost` as the device itself. The API
  client now maps the default `http://localhost:3000` to
  `http://10.0.2.2:3000` on Android while preserving the configured default and
  web behavior.

## Home fix

- `/public/home` now maps featured offers first.
- If `featuredOffers` is empty, Home uses `latestOffers`.
- If `/public/home` fails, Home falls back to `fetchCategories()` plus
  `fetchOffers()`.
- A valid empty result shows `لا توجد عروض حالياً`.
- A genuine request failure shows `تعذر تحميل البيانات، حاول لاحقاً`.
- Category filtering still uses `fetchOffers(categoryId: ...)`.

## Stores fix

- Stores still reads paginated data from `fetchStores().data.items`.
- If `/public/stores` fails, Stores falls back to the store summaries from
  `fetchHome().data.stores`.
- Empty store data shows `لا توجد متاجر حالياً`.
- Genuine request failure shows `تعذر تحميل البيانات، حاول لاحقاً`.
- Store card tap behavior remains unchanged.

## Working flows preserved

- Offers tab/page: unchanged
- Offer bottom sheet: unchanged
- Banner carousel: unchanged
- Category row horizontal scroll: unchanged
- Bottom navigation: unchanged

## Verification

- `flutter pub get`: PASS
- `flutter analyze`: BLOCKED by environment usage limit
- `flutter test`: NOT RUN because analyzer was blocked by environment usage
  limit
- Chrome smoke: not run

## Scope compliance

- No backend changes: PASS
- No database changes: PASS
- No Merchant/Admin Panel changes: PASS
- No redesign: PASS
- No login/favorites/share/maps implemented: PASS
- Bottom navigation unchanged: PASS
- Affario spelling preserved: PASS

## Known gaps

- Run `flutter analyze` and `flutter test` when tool execution budget is
  available.
- Chrome/APK smoke should confirm whether the Android emulator localhost mapping
  resolves the Stores/Home runtime loading issue.

## Final recommendation

Run the blocked verification commands, then accept Sprint 5.1C if analyzer,
tests, and smoke pass.
