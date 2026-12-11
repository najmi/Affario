# Sprint 7.12 — User App Security/Performance Fixes from Audit

## 1. Overall Status

PASS WITH MANUAL DEPENDENCY/ANALYZE VERIFICATION REQUIRED.

Focused User App fixes from Sprint 7.11 were applied without backend, Merchant Panel, Admin Panel, database, navigation architecture, or feature-scope changes.

Important: this sprint adds one dependency, `flutter_secure_storage`, for native token persistence. `flutter pub get` must be run locally before analyze/run verification.

## 2. Files Changed

- `pubspec.yaml`
- `lib/core/storage/auth_token_store.dart`
- `lib/core/storage/auth_token_store_secure.dart`
- `lib/core/utils/refresh_throttle.dart`
- `lib/core/utils/external_action_helper.dart`
- `lib/core/widgets/store_card.dart`
- `lib/app/router/app_shell.dart`
- `lib/features/home/home_screen.dart`
- `lib/features/deals/deals_list_screen.dart`
- `lib/features/stores/stores_list_screen.dart`
- `lib/features/favorites/favorites_screen.dart`
- `lib/features/favorites/favorites_controller.dart`
- `lib/features/menu/request_store_screen.dart`
- `SPRINT_7_12_USER_APP_SECURITY_PERFORMANCE_FIXES_FROM_AUDIT_REPORT.md`

## 3. Sprint 7.11 Findings Addressed

- Native token persistence: addressed with secure storage for non-web platforms.
- Web `dart:html` deprecation: deferred, behavior preserved.
- Home duplicate startup call: addressed by using `/public/home` data for initial Home offers.
- Favorites sequential loading: addressed with parallel loading.
- Pull-to-refresh spam: addressed with a small refresh throttle.
- Arabic mojibake: cleaned in scoped common/placeholder paths.
- Image policy: documented only; no media pipeline changes.

## 4. Secure Native Token Storage

Implemented.

Approach:

- Added `flutter_secure_storage: ^9.2.4`.
- Added `auth_token_store_secure.dart`.
- Updated `auth_token_store.dart` conditional import:
  - Web continues using `auth_token_store_web.dart`.
  - Native/IO uses `auth_token_store_secure.dart`.
  - Fallback remains `auth_token_store_stub.dart`.

Stored values:

- `accessToken`
- `refreshToken`
- `phone` when present

Not stored:

- OTP codes
- raw API responses
- debug data

Logout / refresh handling:

- Existing `AuthSession.clear()` still calls `_store.clear()`, now clearing secure storage on native.
- Existing refresh-token rotation still calls `_persist()`, now updating secure storage on native.

Package changes:

- `pubspec.yaml` changed.
- `pubspec.lock` was not updated because `flutter pub get` was not run in Codex.

Manual step required:

- Run `flutter pub get` in `apps/user_app`.

## 5. Web Storage Cleanup

Deferred.

`auth_token_store_web.dart` still uses `dart:html` and `window.localStorage` to preserve current Flutter Web login/session restore behavior. Replacing it cleanly should use supported web interop, likely `package:web`, but this sprint already uses its single allowed package addition for secure native storage. I deferred web cleanup to avoid adding multiple packages or making a risky interop change.

Current behavior preserved:

- Chrome/web session restore still uses localStorage.
- Tokens are not placed in route params.
- Tokens are not logged or shown in UI.

## 6. Home Network Optimization

Changed.

Before:

- Home startup called `/public/home`.
- Then Home also called `/public/offers`.

After:

- Home startup calls `/public/home`.
- Initial offer cards use `featuredOffers` when available, otherwise `latestOffers`.
- The initial unfiltered Home offer set is stored in `_homeOffers`.
- Tapping `الكل` reuses `_homeOffers` instead of making another immediate `/public/offers` call.
- If `/public/home` fails, the existing fallback still calls `/categories` and `/public/offers`.

Impact on `الكل` consistency:

- The visible Home initial state and manual `الكل` tap now use the same in-memory unfiltered Home feed data.
- Category filtering still uses `/public/offers?categoryId=...`.
- The Offers tab remains the full listing surface.

## 7. Favorites Loading Optimization

Changed.

Before:

- Favorite offers, stores, and categories were loaded sequentially.

After:

- The three favorites requests are loaded in parallel using `Future.wait`.
- 401 handling refreshes the token once, then retries the parallel group.
- Existing toggle behavior remains unchanged.
- Existing immediate add/remove local sync remains unchanged.
- Logout clear behavior remains unchanged.

Partial failure behavior:

- Current UI still treats a failed group load as an overall favorites load error. Partial rendering was not added because it would require a broader UI/state design change.

## 8. Pull-To-Refresh Spam Guard

Implemented.

Added:

- `lib/core/utils/refresh_throttle.dart`

Behavior:

- Ignores repeated refresh while one refresh is already in flight.
- Prevents another refresh for a short 2-second cooldown after completion.

Screens covered:

- Home
- Offers
- Stores
- Favorites

Preserved:

- Offers keeps search/sort/category filters on refresh.
- Stores keeps search/category filters on refresh.
- Favorites reloads authenticated favorites.
- Home keeps the current `الكل` decision on refresh.

## 9. Arabic Mojibake Cleanup

Cleaned scoped User App paths:

- Bottom navigation labels in `app_shell.dart`.
- Suggested store placeholder screen in `request_store_screen.dart`.
- Store summary bullet/branch label in `store_card.dart`.
- External action fallback messages in `external_action_helper.dart`.

Verification:

- `rg -n "Ø|Ù|â|\\?\\?\\?\\?\\?" apps/user_app/lib` returned no matches after cleanup.

No new suggested-store backend behavior was implemented.

## 10. Image Policy

Documentation only.

Current risk:

- Card and detail images are constrained in the UI, but the app can still download full remote images as real merchant content grows.

Recommended future media/performance sprint:

- Add thumbnail URLs for card/home/store list usage.
- Define merchant upload compression standards.
- Define max dimensions and file sizes per image purpose.
- Consider backend-generated thumbnail variants.
- Do not add image caching package until real media volume and behavior are measured.

## 11. Security Preservation

Preserved:

- No token printing.
- No raw JSON shown to users.
- No stack traces shown to users.
- Android permissions remain unchanged and minimal.
- Public browsing remains guest-accessible.
- Logout clears auth state and favorites state.
- OTP development code is only displayed when backend returns it.
- OTP codes are not stored.

## 12. Performance Preservation

Preserved:

- Search debounce.
- Numeric/percent search support:
  - `50%`
  - `50`
- Favorites immediate update behavior from Sprint 7.8-Fix-2.
- Pull-to-refresh from Sprint 7.10, now guarded.
- Home `الكل` visible consistency.
- Offer/store image placeholders.
- No login required for Home, Offers, Stores, or Search.

## 13. Commands Run

- `Get-Content` inspections.
- `Select-String` inspections.
- `rg -n "Ø|Ù|â|\\?\\?\\?\\?\\?" apps/user_app/lib`
- Targeted source scans for Home/Favorites/RefreshThrottle usage.

Not run:

- `flutter pub get` was not run.
- `flutter analyze` was not run after adding the dependency.
- Flutter build/APK was not run.
- Backend server was not run.
- No database commands were run.

Reason:

- This sprint adds a dependency and the user should run `flutter pub get` locally. Previous Flutter tooling calls in this environment also timed out repeatedly.

## 14. Manual Verification Steps

1. Run:
   `cd apps/user_app`
2. Run:
   `flutter pub get`
3. Run:
   `flutter analyze`
4. Start backend.
5. Start User App in Chrome.
6. Verify public browsing as guest:
   - Home
   - Offers
   - Stores
   - Search
7. Verify login/logout/session in Chrome.
8. Verify favorites sync:
   - save offer
   - remove offer
   - follow store
   - unfollow store
9. Verify search:
   - `50%`
   - `50`
   - `قهوة`
10. Verify pull-to-refresh spam guard:
   - Home
   - Offers
   - Stores
   - Favorites
11. Verify Home `الكل` consistency:
   - initial Home offers
   - tap `الكل`
   - confirm visible offer set remains consistent
12. Verify no mojibake on touched placeholder screens:
   - bottom navigation
   - suggested store placeholder
   - store summary cards
13. If secure native storage is implemented:
   - build/run later on Android device
   - login
   - close app fully
   - reopen
   - confirm session persists
14. Confirm no raw JSON, stack traces, or tokens are visible.
15. Later APK:
   - test on Android with PC IP backend URL.
   - observe lag, heat, image loading, and data use.

## 15. Known Limitations

- `pubspec.lock` still needs to be generated/updated by `flutter pub get`.
- Web storage still uses deprecated `dart:html`.
- No image thumbnail/media pipeline fix was implemented.
- Favorites partial-result UI was not added.
- No full offline/last-success cache was added.
- No package/tooling verification was run in Codex after adding `flutter_secure_storage`.

## 16. Smart UX / Product Opportunities

- Last-success cache for Home/Offers/Stores.
- Combined public search endpoint.
- Search no-result analytics.
- Smart thumbnail policy.
- App-wide refresh/data budget.
- Device-level performance budget per screen.
- Personalized loading/empty states later using favorites.
- Offline “last seen offers” later.
- Admin visibility into heavy/slow merchant media later.

## 17. Explicit Confirmation

- Backend not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- No analytics implemented.
- No reminders implemented.
- No marketing preferences implemented.
- No image caching package added.
- No destructive commands used.
- Public browsing remains unauthenticated.
- Product spelling remains Affario.

## 18. Recommended Next Sprint

Recommended next sprint:

`Sprint 7.13 — User App Dependency Verification + Android Device Session QA`

Focus:

- Run `flutter pub get`.
- Run `flutter analyze`.
- Validate secure storage on Android device.
- Confirm web login/session restore still works.
- Smoke test refresh throttles and Home startup behavior.
