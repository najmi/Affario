# Sprint 7.8-Fix-2 — Favorites State Sync + Home Initial All Consistency

## Overall Status

PASS pending manual Chrome verification.

This focused patch fixes the Home initial `الكل` data mismatch and improves authenticated favorites state synchronization after offer/store favorite mutations.

## Files Changed

- `apps/user_app/lib/features/home/home_screen.dart`
- `apps/user_app/lib/features/favorites/favorites_controller.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_8_FIX_2_FAVORITES_STATE_SYNC_HOME_ALL_CONSISTENCY_REPORT.md`

## Root Cause: Home Initial `الكل` Mismatch

Home displayed `الكل` as selected on first load, but the initial offer list came from `/public/home` using `featuredOffers` or `latestOffers`.

Manually tapping `الكل` used `/public/offers` with no category filter, which returned the full public offer list. This made the selected UI state and data source inconsistent.

## Home `الكل` Fix

Initial Home load now:

- still uses `/public/home` for categories, hero/banner, and home context.
- uses `/public/offers` with no category filter for the initial `الكل` offer list.
- does not send the synthetic `الكل` category to the backend.
- preserves real category filtering with `categoryId`.

The initial selected `الكل` state now uses the same public offer source as manually tapping `الكل`.

## Root Cause: Favorites Tab Stale Until Chrome Refresh

Favorite mutations updated only the local favorite ID sets. The visible Favorites tab lists (`offers`, `stores`, `categories`) were not updated after successful add/remove, so the UI stayed stale until a full browser refresh reloaded the favorites from the backend.

## Offer Favorite State Sync Fix

After offer add/remove:

- the offer ID set updates immediately.
- removing an offer also removes the visible favorite offer card immediately.
- on backend failure, the previous visible list and ID state are restored.
- after backend success, favorites are refreshed from the backend without forcing a full tab loading spinner.
- listeners are notified so Home, Deals, Offer Detail, and Favorites tab rebuild from the same singleton controller.

## Store Favorite State Sync Fix

After store follow/unfollow:

- the store ID set updates immediately.
- unfollowing a store removes the visible favorite store card immediately.
- on backend failure, the previous visible list and ID state are restored.
- after backend success, favorites are refreshed from the backend without requiring Chrome refresh.

## Favorites Tab Rebuild/Refresh Behavior

- Favorites tab already listens to `FavoritesController.instance`.
- Favorites tab pull-to-refresh remains available via `RefreshIndicator`.
- Favorite add/remove calls now notify the controller and refresh backend data after successful mutations.
- Logout still clears favorites state through the existing auth listener.
- Empty state appears when all visible favorites are removed.

## Pull-To-Refresh Status

Favorites tab pull-to-refresh was already present and is preserved.

No app-wide pull-to-refresh was added.

## Preserved Behavior

- Public browsing remains guest-accessible.
- Home category row layout and RTL behavior were not redesigned.
- Real category filtering still uses `categoryId`.
- Offer detail bottom sheet was not redesigned.
- Store call, WhatsApp, location/maps, and share behavior were not changed.
- Login/logout/session behavior from Sprint 7.7 was not changed.
- OTP resend countdown from Sprint 7.7-Fix-2 was not changed.
- Category favorite add/save UI remains deferred.
- Synthetic `الكل` is not treated as a backend category favorite.

## What Was Not Implemented

- No backend changes.
- No Merchant Panel changes.
- No Admin Panel changes.
- No database or migration changes.
- No reminders.
- No marketing preferences.
- No push notifications.
- No secure storage.
- No nearby/location ranking.
- No app-wide pull-to-refresh.

## Known Limitations

- When adding a favorite from a card, the full favorite item appears in the Favorites tab after the successful backend refresh. If that refresh fails after the add succeeds, the heart/store state remains correct by ID, but the visible list may need pull-to-refresh.
- Native token persistence remains in-memory only on non-web targets, as previously accepted.

## Commands Run

- `Get-Content` for scoped file inspection.
- `Select-String` for scoped code checks.
- `rg` for scoped text/scope checks.

No Flutter build, APK build, backend server, database command, package install, or destructive command was run.

## Manual Verification Steps

1. Start backend.
2. Start User App in Chrome.
3. Open Home as guest.
4. Confirm `الكل` is selected.
5. Confirm initial offers shown match the result after tapping `الكل`.
6. Tap a real category and confirm filtering still works.
7. Tap `الكل` and confirm all public offers return.
8. Login with OTP if not logged in.
9. Save an offer from Home.
10. Confirm heart fills.
11. Open Favorites tab.
12. Confirm saved offer appears immediately without Chrome refresh.
13. Remove the offer from Favorites tab.
14. Confirm it disappears immediately.
15. Go back Home/Deals and confirm heart is unfilled.
16. Save another offer from offer detail bottom sheet.
17. Confirm it appears in Favorites tab immediately.
18. Follow a store from store detail or store list.
19. Confirm store appears in Favorites tab immediately.
20. Unfollow the store.
21. Confirm it disappears immediately.
22. Test Favorites tab pull-to-refresh.
23. Logout.
24. Confirm Favorites tab returns to guest prompt.
25. Confirm public browsing still works.
26. Confirm OTP resend countdown still works if login is repeated later.

## Scope Confirmation

- Backend not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- Database/migrations not modified.
- No new features implemented.
- No reminders implemented.
- No marketing preferences implemented.
- No secure storage implemented.
- No app-wide pull-to-refresh added.
- No destructive commands used.
- Product spelling remains Affario.

## Recommended Next Sprint

After manual verification, continue with a small User App polish sprint for favorite empty/loading UX or native secure token persistence planning.
