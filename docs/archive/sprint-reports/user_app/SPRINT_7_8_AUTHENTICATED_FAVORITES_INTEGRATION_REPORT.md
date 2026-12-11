# Sprint 7.8 — Authenticated Favorites Integration

## Overall Status

PASS WITH VERIFICATION GAP.

Authenticated favorites are wired in the Flutter User App for offer saves, store follows, and the real Favorites tab. Flutter analysis was attempted but timed out in this environment, so manual verification is still required before acceptance.

## Files Changed

- `apps/user_app/lib/app/router/app_shell.dart`
- `apps/user_app/lib/core/api/api_client.dart`
- `apps/user_app/lib/core/api/user_favorites_api_service.dart`
- `apps/user_app/lib/core/widgets/deal_card.dart`
- `apps/user_app/lib/core/widgets/favorite_action_button.dart`
- `apps/user_app/lib/core/widgets/home_deal_card.dart`
- `apps/user_app/lib/features/auth/auth_session.dart`
- `apps/user_app/lib/features/deals/deal_details_sheet.dart`
- `apps/user_app/lib/features/favorites/favorites_controller.dart`
- `apps/user_app/lib/features/favorites/favorites_screen.dart`
- `apps/user_app/lib/features/stores/store_details_screen.dart`
- `apps/user_app/lib/features/stores/stores_list_screen.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_8_AUTHENTICATED_FAVORITES_INTEGRATION_REPORT.md`

## Favorite UI Audit Summary

- Home offer cards had a visual-only heart icon; now wired to offer favorites.
- Deals list cards had a visual-only heart button; now wired to offer favorites.
- Offer detail bottom sheet had visual/mock save actions; the heart and save action now use real offer favorites.
- Store list cards had a “follow later” placeholder; now wired to store favorites.
- Store detail had a “follow later” placeholder; now wired to store favorites.
- Favorites tab was placeholder-only; now loads real authenticated favorites.
- Category cards/chips do not currently have a clear save affordance, so category add/save UI is deferred. Saved categories returned by backend can be shown and removed from the Favorites tab.

## Favorites API Client Summary

Added `UserFavoritesApiService` for:

- `GET /users/me/favorites/offers`
- `POST /users/me/favorites/offers/:id`
- `DELETE /users/me/favorites/offers/:id`
- `GET /users/me/favorites/stores`
- `POST /users/me/favorites/stores/:id`
- `DELETE /users/me/favorites/stores/:id`
- `GET /users/me/favorites/categories`
- `POST /users/me/favorites/categories/:id`
- `DELETE /users/me/favorites/categories/:id`

The parser accepts direct arrays, paginated `items`, and nested favorite records such as `offer`, `deal`, `store`, `merchantStore`, and `category`.

## Favorite State Management Summary

Added a lightweight singleton `FavoritesController` using `ChangeNotifier`.

- Tracks favorite offer IDs.
- Tracks favorite store IDs.
- Tracks favorite category IDs.
- Loads favorites after login/session restore.
- Clears state when logout/session clear occurs.
- Refreshes favorites from the Favorites tab with pull-to-refresh.
- Uses optimistic updates for save/remove actions and reverts on failure.
- Retries once after 401 if the existing session refresh succeeds.

## Offer Favorite Behavior

- Guest tap prompts login through `AuthSession.requireAuth(context)`.
- After login, the same tap path attempts the favorite action.
- Authenticated tap on unfilled heart calls backend add favorite.
- Authenticated tap on filled heart calls backend remove favorite.
- Busy state disables duplicate rapid taps.
- Home cards, Deals tab cards, and offer detail sheet are wired.

## Store Follow Behavior

- Store list and store detail now use the same authenticated favorite/follow button.
- Authenticated follow calls backend store favorite add.
- Authenticated unfollow calls backend store favorite remove.
- Guest follow prompts login.
- Share/call/WhatsApp/location behavior was not changed.

## Category Favorite Behavior

Category favorite backend methods were added, and saved categories are shown in the Favorites tab if the backend returns them.

Adding category favorites from Home/category chips is deferred because there is no existing clear save/favorite affordance, and this sprint should not clutter or redesign the category row. The synthetic `الكل` category is not sent to the backend.

## Favorites Tab Behavior

Guest state:

- Shows login prompt:
  - `سجل الدخول لعرض مفضلاتك`
  - `احفظ عروضك ومتاجرك المفضلة وتابعها من أي جهاز`

Authenticated state:

- Shows loading while fetching.
- Shows empty state if no favorites exist.
- Shows sections:
  - `العروض المحفوظة`
  - `المتاجر المتابعة`
  - `الفئات المحفوظة`
- Offer favorites use existing deal card and open existing offer detail.
- Store favorites open existing store detail.
- Category favorites are shown as removable chips.

## Auth/Session Interaction

- `AuthSession` now exposes a narrow `accessTokenForRequest()` helper.
- `AuthSession` now exposes `refreshForRequest()` for authenticated user-app APIs.
- `AppShell` requests favorites load after session restore.
- Favorites clear automatically when the session is unauthenticated.
- Public browsing does not require login.

## Error Handling Messages

Favorites actions use readable Arabic messages:

- Login required: `سجل الدخول لحفظ عروضك المفضلة`
- Save success: `تم الحفظ في المفضلة`
- Remove success: `تمت الإزالة من المفضلة`
- Store follow success: `تمت متابعة المتجر`
- Store unfollow success: `تم إلغاء متابعة المتجر`
- Network: `تعذر الاتصال بالخادم حالياً`
- Auth expired: `انتهت الجلسة. سجل الدخول مرة أخرى`
- Generic: `حدث خطأ غير متوقع. حاول مرة أخرى`

Raw JSON errors and tokens are not exposed.

## Preserved Behavior

- Home public browsing remains unauthenticated.
- Public offer/store/category APIs were not changed.
- Offer detail bottom sheet remains the same public browsing surface.
- Store detail share/contact/location placeholders were not changed.
- Login/logout/session behavior from Sprint 7.7 was preserved.
- OTP resend countdown from Sprint 7.7-Fix-2 was not changed.
- Arabic RTL was preserved.

## What Was Not Implemented

- No backend changes.
- No reminders.
- No marketing preferences.
- No push notifications.
- No secure storage package.
- No nearby/location ranking.
- No subcategory backend filtering.
- No category favorite add UI on Home because no safe affordance exists yet.
- No real SMS/WhatsApp sending was added.

## Known Limitations

- Native mobile token persistence remains in-memory only, as previously accepted.
- Category favorite add/save UI is deferred until a clear UX affordance is designed.
- Favorite list content depends on the backend favorite response shape and available fields.
- `dart format` and `flutter analyze` both timed out in this environment, so local manual verification is required.

## Commands Run

- `rg` and `Get-Content` for scoped inspection.
- `dart format ...` scoped to touched User App files: TIMED OUT after 120 seconds.
- `flutter analyze` from `apps/user_app`: TIMED OUT after 180 seconds.
- `Get-Process` and `Stop-Process` were used to confirm/stop the timed-out formatter process.

No backend commands, backend tests, merchant panel commands, admin panel commands, database commands, Flutter build, or destructive filesystem commands were run.

## Manual Verification Steps

1. Start backend.
2. Start User App in Chrome:

   ```powershell
   cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
   flutter run -d chrome --dart-define=AFFARIO_API_BASE_URL=http://localhost:3000 --dart-define=AFFARIO_MERCHANT_PANEL_URL=http://localhost:3001
   ```

3. As guest, open Home.
4. Tap heart/save on an offer.
5. Confirm login prompt appears.
6. Login using development OTP.
7. Return to offer and save it.
8. Confirm heart becomes filled.
9. Open Favorites tab.
10. Confirm saved offer appears.
11. Remove saved offer.
12. Confirm it disappears or updates.
13. Open Store detail.
14. Follow store.
15. Confirm store appears in Favorites tab.
16. Unfollow store.
17. Confirm it updates.
18. Test category favorite removal only if saved categories exist from backend.
19. Logout.
20. Confirm Favorites tab returns to guest login prompt.
21. Confirm public browsing still works after logout.
22. Refresh Chrome if practical.
23. Confirm authenticated favorites reload if session is restored.
24. Confirm no OTP is required for public browsing.

## Explicit Scope Confirmation

- Backend not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- Database/migrations not modified.
- No reminders implemented.
- No marketing preferences implemented.
- No real SMS/WhatsApp sent.
- No destructive commands used.
- Product spelling remains Affario.

## Recommended Next Sprint

Sprint 7.9 should focus on hardening User App profile/preferences or native secure token persistence, after Sprint 7.8 manual verification confirms favorites are stable.
