# Sprint 7.11 — User App Security + Performance QA Audit

## 1. Overall Status

PASS WITH PRIORITIZED FOLLOW-UP FIXES.

No P0 blockers were found in this high-level audit. The app is reasonable for continued pilot preparation, but several P1/P2 items should be addressed before a wider pilot, especially secure native token persistence, web storage cleanup, and API/data-loading efficiency.

## 2. Files Changed

- `lib/core/utils/external_action_helper.dart`
- `SPRINT_7_11_USER_APP_SECURITY_PERFORMANCE_QA_AUDIT_REPORT.md`

## 3. Executive Summary

The User App currently keeps public browsing unauthenticated, avoids printing tokens, uses readable user-facing errors in core flows, and disposes the main controllers/timers reviewed. Android permissions are minimal: only `INTERNET` is requested.

The main risks are not immediate launch blockers, but they matter before a broader pilot:

- Native mobile token persistence is currently in-memory only, so login will not survive process death.
- Web token persistence uses localStorage via deprecated `dart:html`, which is accepted for now but should be replaced.
- Home makes two public calls on initial load even though `/public/home` already includes home data.
- Favorites loads offers, stores, and categories sequentially.
- Search performs two requests per meaningful query: offers and stores.
- Images are constrained in the UI but rely on full remote images; there is no thumbnail policy yet.

## 4. Security Audit

### Token / Session Storage

Inspected:

- `features/auth/auth_session.dart`
- `core/storage/auth_token_store.dart`
- `core/storage/auth_token_store_base.dart`
- `core/storage/auth_token_store_stub.dart`
- `core/storage/auth_token_store_web.dart`
- `core/api/user_auth_api_service.dart`
- `core/api/user_favorites_api_service.dart`

Findings:

- Access and refresh tokens are held in `AuthSession` private fields.
- Authenticated API calls attach `Authorization: Bearer <token>` in service headers.
- Tokens are not passed through routes.
- Tokens are not displayed in UI.
- No token printing was found.
- Logout calls backend logout when an access token exists, then clears local session.
- `AuthSession.clear()` clears local tokens and notifies listeners.
- `FavoritesController` listens to auth changes and clears local favorites state on logout/unauthenticated state.
- Auth restore is guarded by `_restoreAttempted`, reducing repeated restore calls.

Accepted limitations:

- Non-web storage uses `_MemoryAuthTokenStore`, so native mobile token persistence is in-memory only.
- Web storage uses `window.localStorage` through `dart:html`.

Recommendation:

- Add a dedicated secure mobile storage sprint before wider pilot.
- Replace deprecated `dart:html` web storage with the supported web interop approach in a small storage cleanup sprint.

### Logs / Debug Prints / Error Exposure

Searches:

- `print(`
- `debugPrint`
- `log(`
- `accessToken`
- `refreshToken`
- `Authorization`
- stack trace/error surfaces

Findings:

- No `print`, `debugPrint`, or `log` calls were found in `apps/user_app/lib`.
- Tokens are referenced only for storage and Authorization headers.
- User-facing error helpers map technical API failures into Arabic messages.
- `ApiException.toString()` includes message/code/status, but it is not printed or shown directly in audited screens.
- No raw JSON, stack traces, request IDs, or tokens were found in user-facing error paths.

Tiny fix applied:

- Normalized corrupted fallback messages in `ExternalActionHelper` for phone, WhatsApp, maps, and generic external URL launch failures.

### Android Permissions / External Intents

Inspected:

- `android/app/src/main/AndroidManifest.xml`
- `core/utils/external_action_helper.dart`
- `core/widgets/share_options_sheet.dart`

Findings:

- Requested Android permission: `android.permission.INTERNET` only.
- No sensitive permissions such as camera, location, contacts, microphone, or storage are requested.
- `queries` include process text, `tel`, `http`, and `https`.
- Phone links use `tel:`.
- WhatsApp links use `https://wa.me`.
- Maps links use Google Maps HTTPS search URLs.
- Missing phone/location cases show fallback messages.
- Phone and WhatsApp numbers are normalized to digits before launch.

Recommendations:

- Keep permission set minimal.
- Later add explicit package visibility handling only if a specific native integration requires it.

## 5. Performance Audit

### API Calls / Data Loading

Inspected flows:

- Home
- Offers
- Stores
- Search
- Favorites
- Store detail
- Offer detail bottom sheet
- Auth login/OTP
- App shell/session restore

Findings:

- Home initial load calls `/public/home` and then `/public/offers`. This ensures `الكل` consistency, but it is extra network work.
- Home fallback calls `/categories` and `/public/offers`.
- Offers tab loads `/public/offers` with `limit: 30`.
- Stores tab loads `/public/stores`, with `/public/home` fallback only when no filters/search are active.
- Search screen loads categories once for suggestions, then calls `/public/offers` and `/public/stores` for each meaningful query.
- Favorites loads favorite offers, stores, and categories sequentially.
- Store detail calls `/public/stores/:id`.
- Offer bottom sheet calls `/public/offers/:id`.
- Auth restore is initiated once by `AppShell`, then favorites load after restore.

Risks:

- Home duplicate public calls may increase startup data use.
- Favorites sequential loading can feel slower than necessary.
- Search two-call pattern can double backend traffic for active typing.

### Search Debounce / Network Usage

Findings:

- Offers, Stores, and Search use 450 ms debounce.
- Sprint 7.9 percent/numeric search behavior is preserved.
- Minimum query handling prevents most one-character request spam.
- Search still calls two endpoints per meaningful query.

Recommendations:

- Consider a combined lightweight public search endpoint later.
- Consider request cancellation or stale-response guarding if users type quickly on slow networks.

### Images / Cards

Inspected:

- `core/widgets/affario_network_image.dart`
- `core/widgets/deal_card.dart`
- `core/widgets/home_deal_card.dart`
- `core/widgets/store_card.dart`
- `features/stores/store_details_screen.dart`
- `features/deals/deal_details_sheet.dart`

Findings:

- Offer and home cards use constrained image containers.
- `AffarioNetworkImage` handles null/empty image URLs and has an error fallback.
- `Image.network` uses explicit `width`, `height`, and `fit`.
- Store detail cover and logo have fallbacks.
- Some store/logo uses use `NetworkImage` directly in `CircleAvatar`, with size constraints.
- No image caching or thumbnail package is present.
- Assets folders contain only `.gitkeep`, so APK asset bloat is currently low.

Recommendations:

- Define backend thumbnail sizes for offer cards, home cards, store logos, and covers.
- Add upload compression/thumbnail generation later.
- Consider a caching strategy only after real media volume is known.

### Timers / Controllers / Dispose

Searches included:

- `Timer`
- `TextEditingController`
- `PageController`
- `AnimationController`
- `ScrollController`
- `FocusNode`
- `StreamSubscription`
- `dispose(`

Findings:

- Home banner `Timer` and `PageController` are disposed.
- Offers search debounce and `TextEditingController` are disposed.
- Stores search debounce and `TextEditingController` are disposed.
- Search debounce and `TextEditingController` are disposed.
- Login phone controller is disposed.
- OTP resend timer and code controller are disposed.
- Store detail and offer detail close API clients.
- No missed obvious controller/timer disposal was found.

### Rebuild / State Management

Findings:

- Global singletons `AuthSession` and `FavoritesController` are simple and predictable.
- Favorite buttons listen to both auth and favorites; this is functional but can rebuild many favorite buttons when favorites state changes.
- `FavoritesController` may notify after each busy/favorite update and after refresh; acceptable for MVP, but it can be optimized later.
- Pull-to-refresh reloads full screen data and does not rate-limit repeated pulls.

Recommendations:

- Keep current state model for MVP.
- Later optimize favorite button rebuilds if scrolling becomes janky.
- Add last-success cache/rate limiting only after pilot feedback.

### Pull-To-Refresh Behavior

Findings:

- Home refresh resets selected category to `الكل`.
- Offers refresh preserves search/sort/category filters.
- Stores refresh preserves search/category filters.
- Favorites refresh reloads authenticated favorites.

Risk:

- Home refresh clearing selected category may be surprising if the user expects category refresh, but it matches the current `الكل` consistency decision.

## 6. UI / UX Stability Audit

Findings:

- Core public browsing remains available as guest.
- Auth failures do not block public browsing.
- Main screens have loading/error/empty states from Sprint 7.10.
- Offer detail bottom sheet handles unavailable offer.
- Store detail now has retry/back error state from Sprint 7.10.
- Some older non-core/future surfaces still contain mojibake strings, such as the suggested store placeholder screen and some app-shell/store summary labels. This is not a security blocker but should be cleaned up before APK polish.
- Known overflow-prone areas remain worth manual device testing:
  - Home category row.
  - Offer bottom sheet.
  - Store cards.
  - Favorites cards.

## 7. Risk Scoring Table

| Priority | Area | Risk | Impact | Recommended Fix | Recommended Sprint | Status |
|---|---|---|---|---|---|---|
| P0 | APK/Pilot blockers | No P0 found | No immediate stop-ship security/perf blocker found in this audit | Continue with focused P1 fixes | Sprint 7.12 | Deferred |
| P1 | Native token storage | Non-web token persistence is in-memory only | User loses session after process death; poor pilot UX | Add secure mobile token storage | Sprint 7.12 | Deferred |
| P1 | Web token storage | Web uses localStorage via deprecated `dart:html` | Accepted local dev behavior, but not ideal long-term | Replace with supported web storage interop | Sprint 7.12 | Deferred |
| P1 | Home network usage | Home calls `/public/home` and `/public/offers` on initial load | Extra startup network/data use | Use `/public/home` data first, fetch offers only when needed | Sprint 7.12 | Deferred |
| P1 | Image policy | Full-size remote images may load in small cards | Data/scroll performance risk as content grows | Add thumbnail standards in backend/media and client usage | Media/performance sprint | Deferred |
| P2 | Favorites loading | Favorites loads offers/stores/categories sequentially | Slower favorites load | Parallelize or provide combined endpoint | Sprint 7.12 or backend follow-up | Deferred |
| P2 | Search network usage | Search calls offers and stores per meaningful query | Higher request volume | Consider combined search endpoint or request cancellation | Search follow-up | Deferred |
| P2 | Pull refresh spam | Pull-to-refresh can be repeated quickly | Backend/data use spike by active users | Add lightweight refresh cooldown/last-success cache | Sprint 7.12 | Deferred |
| P2 | Favorite button rebuilds | Global controller notifies all favorite buttons | Potential jank on long lists | Optimize rebuild scope if measured | Post-pilot performance | Deferred |
| P2 | UI text stability | Some placeholder/older screens still have mojibake strings | Unpolished UX on less-used paths | Arabic text cleanup sweep | Sprint 7.12 or polish sprint | Deferred |
| P3 | Offline UX | No last-success cache/offline state | Blank/error states under poor network | Add local last-success cache later | Post-pilot | Deferred |
| P3 | Analytics | No performance/search telemetry | Harder to identify real usage issues | Add privacy-conscious telemetry later | Future analytics sprint | Deferred |

## 8. Tiny Fixes Applied

Applied one small user-facing safety cleanup:

- `ExternalActionHelper` fallback messages for phone, WhatsApp, maps, and external URL failures were changed from corrupted mojibake strings to readable Arabic.

No API behavior, auth behavior, route behavior, or storage behavior was changed.

## 9. What Was Not Changed

- No backend changes.
- No Merchant Panel changes.
- No Admin Panel changes.
- No packages added.
- No secure storage implemented.
- No analytics implemented.
- No push notifications.
- No reminders.
- No marketing preferences.
- No navigation architecture changes.
- No caching/offline mode.
- No image caching package.
- No APK/build work.

## 10. APK Readiness Checklist

### Android Device Smoke Test

- Install debug/release APK on an average Android phone.
- Open Home, Offers, Stores, Search, Favorites, Menu.
- Confirm RTL and Arabic text render correctly.
- Confirm app remains responsive during scroll.

### Network Off/On

- Start app with network off.
- Confirm readable error states.
- Turn network on.
- Pull-to-refresh Home, Offers, Stores.
- Confirm recovery without app restart.

### Slow Network

- Test with throttled network if possible.
- Confirm loading indicators appear.
- Confirm no raw errors appear.
- Confirm bottom sheets do not hang indefinitely.

### Login / Session / Logout

- Request OTP.
- Verify OTP.
- Restart Chrome/app session.
- Confirm web session restore works.
- Logout.
- Confirm Favorites state clears.

### Favorites Sync

- Save offer.
- Save store.
- Save category if surfaced.
- Confirm favorite button updates immediately.
- Remove favorite.
- Confirm Favorites tab updates without refresh.

### Search Performance

- Search `50%`.
- Search `50`.
- Search `قهوة`.
- Type quickly and observe request feel/loading.
- Confirm short meaningless queries do not spam visible results.

### Image Loading

- Scroll Home/Offers/Stores for several minutes.
- Confirm missing images show placeholders.
- Confirm broken image URLs do not crash.
- Watch for stutter when many images load.

### Memory / Resource

- Scroll Home/Offers/Stores for several minutes.
- Switch tabs repeatedly.
- Open/close offer bottom sheet repeatedly.
- Open Store Detail repeatedly.
- Confirm no growing lag or hot device symptoms.

### Security

- Confirm no tokens in browser/device logs.
- Confirm no raw JSON or stack traces in UI.
- Confirm app works as guest.
- Confirm logout clears authenticated state.

### Performance Warning Signs

- Device gets hot.
- Scrolling becomes laggy.
- Repeated loading spinner appears after tab switches.
- High data usage during simple browsing.
- Images take too long or reload repeatedly.

## 11. Smart UX / Product Opportunities

- Last-success cache for Home/Offers/Stores to reduce blank states.
- Search no-result term tracking later.
- Smart image thumbnail policy.
- Pull-to-refresh rate limiting if users spam refresh.
- App-wide data usage policy.
- Lightweight offline “last seen offers” later.
- Personalization using favorites later.
- Merchant image upload compression/thumbnail standards.
- Admin visibility into slow/heavy content later.
- Performance budget per screen.

## 12. Known Limitations

- Audit is static/high-level and does not replace device profiling.
- No APK build was run.
- No backend server was started.
- `dart format --output=none` timed out in this environment.
- `flutter analyze` was not rerun in this sprint after the formatter timeout.
- Existing accepted limitation remains: native mobile storage is in-memory only.
- Existing accepted limitation remains: web storage uses `dart:html` and localStorage.

## 13. Commands Run

- `Get-Content` inspections for user app auth/session/storage/API/UI files.
- `rg -n "print\\(|debugPrint|\\blog\\(" apps/user_app/lib`
- `rg -n "accessToken|refreshToken|Authorization" apps/user_app/lib`
- `rg -n "Timer|AnimationController|TextEditingController|ScrollController|PageController|FocusNode|StreamSubscription|dispose\\(" apps/user_app/lib`
- `rg -n "Image\\.network|NetworkImage|AffarioNetworkImage|ListView|RefreshIndicator|FutureBuilder" apps/user_app/lib`
- `Select-String` for external action helper mojibake cleanup.
- `dart format --output=none lib/core/utils/external_action_helper.dart`: timed out after 30 seconds.

No destructive commands were run.

## 14. Manual Verification Guidance

1. Start backend.
2. Start User App in Chrome.
3. Verify public browsing as guest:
   - Home
   - Offers
   - Stores
   - Search
4. Verify login/logout/session.
5. Verify favorites sync.
6. Verify search:
   - `50%`
   - `50`
   - `قهوة`
7. Verify pull-to-refresh:
   - Home
   - Offers
   - Stores
   - Favorites
8. Scroll Home/Offers/Stores for several minutes.
9. Switch tabs repeatedly.
10. Open/close offer bottom sheet repeatedly.
11. Stop backend temporarily and confirm readable error/retry states.
12. Confirm no raw JSON, stack traces, or tokens are visible.
13. Later APK:
   - test on Android phone using PC IP.
   - observe lag, heat, data usage, and image loading.

## 15. Recommended Next Sprint

Recommended next sprint:

`Sprint 7.12 — User App Security/Performance Fixes from Audit`

Suggested Sprint 7.12 focus:

- Add secure native token persistence.
- Replace web `dart:html` storage usage.
- Reduce Home initial duplicate API calls.
- Parallelize or combine favorites loading.
- Add a small last-success cache/rate-limit strategy for refresh-heavy screens.
- Run an Arabic text cleanup sweep on older placeholder paths.

## 16. Explicit Confirmation

- Backend not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- No packages added.
- No secure storage implemented.
- No analytics implemented.
- No destructive commands used.
- Product spelling remains Affario.
