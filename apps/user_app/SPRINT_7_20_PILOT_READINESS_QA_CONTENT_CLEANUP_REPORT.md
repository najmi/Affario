# Sprint 7.20 - Pilot Readiness QA + Content Cleanup Gate

## Overall Status

FIX APPLIED WITH TOOLING VERIFICATION GAP

This was handled as a controlled User App QA/content cleanup gate. No backend, database, panel, package, dependency, auth logic, or favorites logic changes were made.

## Files Changed

- `lib/features/menu/menu_screen.dart`
- `lib/features/menu/help_support_screen.dart`
- `lib/features/favorites/favorites_screen.dart`
- `lib/features/auth/login_screen.dart`
- `lib/features/auth/otp_screen.dart`

## Auth QA Summary

Reviewed login and OTP screens for pilot-facing text, hints, spacing, and raw technical messages.

Existing safeguards remain:

- Phone hint is light muted gray.
- OTP hint is light muted gray.
- Typed text remains default dark/readable.
- Auth errors use Arabic friendly messages through `authErrorMessage`.

## Auth Fixes Made

- Added bottom padding to login and OTP scroll views to reduce keyboard/bottom-edge crowding.
- No OTP, auth, session, token, or storage logic was changed.

## Favorites QA Summary

Reviewed Favorites empty, guest, saved offer/store/category display, and existing favorite actions.

Existing safeguards remain:

- Favorites errors use Arabic friendly messages through `favoritesErrorMessage`.
- Saved category chips use approved category labels.
- Saved offers/stores reuse sanitized card adapters/widgets.

## Favorites Fixes Made

- Added bottom padding to the Favorites list to avoid bottom navigation crowding.
- No favorites persistence or add/remove behavior was changed.

## Menu + Help & Support QA Summary

Menu and Help & Support were reviewed for mojibake, dead taps, readable Arabic, and back-navigation safety.

## Menu / Support Fixes Made

- Replaced mojibake Help & Support menu label with readable Arabic.
- Rewrote Help & Support screen copy as readable Arabic UTF-8-safe strings.
- Added safe `سيتم تفعيل هذا القسم لاحقاً` feedback for menu rows that previously had empty tap handlers.
- Added ellipsis guards for long menu titles/subtitles.
- Added bottom padding to the Menu list.

## Pilot Content Cleanup Summary

Cleaned obvious pilot-blocking content issues in Menu and Help & Support.

Existing Sprint 7.19 sanitization remains active for public offer/store data:

- repeated `?`
- empty/invalid display text
- `null`
- `undefined`
- raw JSON-like snippets
- invalid location/address fallback

## Invalid Text Patterns Found / Fixed

Fixed:

- Mojibake in Menu Help & Support label.
- Mojibake throughout Help & Support screen.
- Silent empty menu tap handlers.

No user-facing repeated question-mark placeholders, incorrect product spelling, or category asset regressions were found in touched paths.

## Safe Fallbacks Used

- Invalid location/address remains handled as `الموقع غير محدد`.
- Disabled/future menu actions show a safe Arabic snackbar.

## App-Wide Visual Scan Summary

Small visual safety checks applied:

- Auth, Favorites, Menu, and Help & Support now have better bottom padding.
- Menu text has line/overflow guards.
- Help & Support uses readable cards and standard AppBar back behavior.

## Regression Confirmation

- Banner timing from Sprint 7.19 remains unchanged at around 6 seconds.
- Invalid text sanitization remains in `public_browsing_adapters.dart`.
- Search aliases were not changed.
- Percent threshold logic was not changed.
- Full category config still has 18 entries.
- Details navigation was not changed.
- Flutter IconData category icon approach was preserved.
- No `Image.asset`, `flutter_svg`, or category image asset usage was introduced.

## Flutter Analyze Result

`flutter analyze` was run from `apps/user_app` and timed out after 180 seconds. No pass/fail analyzer diagnostics were produced in this environment.

## Commands Run

- `Get-Content`
- `Get-ChildItem`
- `Select-String`
- `rg`
- Static category count check: 18
- `dart format` on touched Dart files: timed out after 120 seconds
- `flutter analyze`: timed out after 180 seconds

## Manual QA Checklist

- [ ] Run `flutter analyze`.
- [ ] Open app as guest.
- [ ] Open login/phone screen.
- [ ] Confirm phone hint is light and typed text is readable.
- [ ] Open OTP/code screen.
- [ ] Confirm OTP hint is light and typed text is readable.
- [ ] Confirm auth errors/loading text is not raw technical text if visible.
- [ ] Logout if available; confirm no crash.
- [ ] Open Favorites.
- [ ] Confirm empty or saved state is clean.
- [ ] Toggle favorite from an offer card if possible.
- [ ] Toggle favorite from offer details if possible.
- [ ] Toggle favorite/follow from store card/details if possible.
- [ ] Open Menu.
- [ ] Open Help & Support.
- [ ] Confirm Help & Support back works.
- [ ] Check Home for invalid text and banner presence.
- [ ] Check Offers for invalid text and legacy labels.
- [ ] Check Offer details for invalid text and overflow.
- [ ] Check Stores for invalid text and legacy labels.
- [ ] Check Store details for invalid text and overflow.
- [ ] Check Search for invalid text/no-results.
- [ ] Confirm no `??????`.
- [ ] Confirm no visible `null`.
- [ ] Confirm no visible `undefined`.
- [ ] Confirm no raw JSON-like text.
- [ ] Confirm no mojibake.
- [ ] Confirm no huge expiry text.
- [ ] Search `كافيه`; confirm `مقاهي` behavior.
- [ ] Search `ملابس`; confirm it does not show `مقاهي`.
- [ ] Search `موبايل`; confirm it does not show `مقاهي`.
- [ ] Search `غسالة`; confirm it does not show `مقاهي`.
- [ ] Search `10%`; confirm threshold.
- [ ] Search `%10`; confirm threshold.
- [ ] Open Offers category filter; confirm all 18 categories.
- [ ] Open Stores category filter; confirm all 18 categories.
- [ ] Navigate all bottom tabs.
- [ ] Confirm no unintended blank pages.
- [ ] Confirm no broken icons.
- [ ] Confirm bottom nav does not cover important content.

## Known Limitations

- Formatter/analyzer tooling timed out inside Codex.
- Manual QA is required for real tap behavior, logout behavior, favorites state changes, share sheets, and device/browser visual inspection.
- This sprint did not add new support systems, chat, deep links, or backend features.

## Scope Compliance

- Backend not modified.
- Database not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- No packages added.
- No dependency upgrades.
- No auth/session/storage logic changes.
- No favorites logic changes.
- No image category assets.
- No `flutter_svg`.
- No destructive commands.
- Affario spelling preserved.

## Recommended Next Sprint

Run local analyzer/manual pilot QA, then proceed to a small pilot-signoff sprint for any device-specific screenshot issues found during testing.
