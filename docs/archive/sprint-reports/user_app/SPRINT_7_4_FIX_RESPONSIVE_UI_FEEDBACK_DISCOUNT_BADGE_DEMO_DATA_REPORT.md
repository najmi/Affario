# Sprint 7.4-Fix - Responsive UI Fixes + Bottom Sheet Feedback + Empty Discount Badge + Demo Contact Data

## Overall Status

PASS WITH MANUAL VERIFICATION REQUIRED.

Focused fixes were applied for the User App offer bottom sheet feedback, compact Home category card overflow risk, empty discount badges, and local/demo contact/location seed data. No Flutter build, Flutter test, backend server, Prisma, or device verification commands were run.

## Files Changed

User App:

- `apps/user_app/lib/features/deals/deal_details_sheet.dart`
- `apps/user_app/lib/core/widgets/category_card.dart`
- `apps/user_app/lib/features/home/home_screen.dart`
- `apps/user_app/lib/core/widgets/home_deal_card.dart`
- `apps/user_app/lib/core/widgets/deal_card.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_4_FIX_RESPONSIVE_UI_FEEDBACK_DISCOUNT_BADGE_DEMO_DATA_REPORT.md`

Backend seed/demo data:

- `backend/prisma/seed.ts`

## Bottom Sheet Feedback Visibility Fix

Cause:

- Offer detail actions were using `ScaffoldMessenger` from inside the modal bottom sheet.
- On mobile verification, those SnackBars appeared behind the sheet and were only visible after closing it.

Fix:

- `DealDetailsSheet` now owns local feedback state.
- The hero save action shows an in-sheet feedback pill while the sheet remains open.
- The existing placeholder action helper now shows a modal-layer feedback pill instead of a page SnackBar, so feedback appears above the offer sheet.
- The affected action messages are readable Arabic for save, reminder, WhatsApp, call, and location fallback states.

Messages affected:

- `سيتم تفعيل هذه الميزة لاحقاً`
- `رقم الهاتف غير متوفر حالياً`
- `واتساب غير متوفر لهذا العرض حالياً`
- `موقع العرض غير متوفر حالياً`

## Home Category Overflow Fix

Cause:

- Compact category cards were too close to their vertical height budget once Arabic labels wrapped to two lines.
- The previous row height and compact internal spacing left only a few pixels of tolerance.

Fix:

- Compact category card vertical padding, icon size, icon/text gap, text height, and text scale tolerance were adjusted.
- Home category row height was increased from `112` to `120`.
- Card width now uses a responsive visible-card target:
  - about 4 cards on common phone widths
  - about 3.5 cards on very small widths where forcing 4 risks overflow

The `الكل` category entry, horizontal scrolling, selection state, and `categoryId` filtering behavior are preserved.

## Responsive Device Safety

Target logical widths considered for manual verification:

- 320 px small phones / iPhone SE-like
- 360 px common Android
- 390 px iPhone standard
- 412 px common Android large
- 430 px large phones / Pro Max-like

Layout safety approach:

- Compact category cards no longer rely on a one-device tight height.
- Two-line Arabic labels use controlled line height, ellipsis, and capped text scaling.
- Small widths may show closer to 3.5 cards instead of forcing exactly 4.
- No iPhone physical testing was performed or claimed.

## Empty Discount Badge Fix

Affected widgets:

- `HomeDealCard`
- `DealCard`
- offer detail hero image badge

Condition:

- Discount badges now render only when `deal.discountLabel.trim().isNotEmpty`.
- Offers with empty/null-derived labels do not show an empty red badge/circle.
- Offers with valid discount labels still render the existing red badge style.

No fake discount values were added.

## Demo Contact/Location Data

Updated in local/demo seed data:

- Demo store phone: `0912345678`
- Demo store WhatsApp: `0912345678`
- Demo store address: `Tripoli, Libya`
- Demo store latitude: `32.8872`
- Demo store longitude: `13.1913`
- Demo main branch uses the same local/testing values.

Notes:

- This is local/demo seed data only.
- No private founder number was added.
- No schema or migration was changed.
- Prisma seed was not run by Codex; rerun seed manually when you want the local database updated.

## Preserved Behavior

- Home public browsing preserved.
- Home `الكل` category entry preserved.
- Home category filtering with `categoryId` preserved.
- Public search/filter behavior from Sprint 7.2 preserved.
- Stores tab public search/filter preserved.
- Offer detail bottom sheet preserved.
- Store detail page and store actions preserved.
- Share behavior preserved.
- Public offer image rendering preserved.
- Arabic RTL layout preserved.

## Known Limitations / TODOs

- Favorites remain a future sprint.
- OTP/user login remains a future sprint.
- Subcategory public filtering remains a future sprint.
- Nearby/location ranking remains a future sprint.
- iPhone physical testing remains pending.
- Production/staging domains and final deep links remain pending.
- Offer-level call/WhatsApp still depend on public API contact fields; this patch keeps safe visible fallback messages.

## Commands Run

Read-only/scoped inspection commands were run with `Get-Content`, `Select-String`, `rg`, and `Get-ChildItem`.

A scoped PowerShell text replacement was used only on `apps/user_app/lib/features/deals/deal_details_sheet.dart` to replace corrupted/escaped Arabic UI strings with safe Unicode-escaped Arabic.

No verification commands were run:

- No Flutter tests.
- No Flutter build/APK.
- No Flutter run/dev server.
- No backend dev server.
- No Prisma commands.
- No destructive commands.

Manual verification left to user.

## Manual Verification Steps

1. Start backend normally and ensure seed has been rerun if demo contact/location data needs testing.
2. Run the User App on Chrome or Android with the correct `AFFARIO_API_BASE_URL`.
3. Open an offer detail bottom sheet.
4. Tap save, reminder, WhatsApp, call, and location actions.
5. Confirm feedback appears immediately while the sheet remains open.
6. Verify Home category cards at responsive Chrome widths: `320`, `360`, `390`, `412`, `430`.
7. Confirm no category bottom overflow warnings appear.
8. Confirm about 4 cards remain visible where practical, and small widths prioritize no overflow/readability.
9. Confirm `الكل` still works.
10. Confirm category filtering still works.
11. Confirm offers with discount labels show badges.
12. Confirm offers without discount labels do not show empty red badges.
13. Confirm share still works.
14. Confirm store action buttons still work or show readable fallback messages.
15. Verify Android APK on the founder's phone.
16. Treat iPhone physical verification as pending.

## Scope Compliance

- Merchant Panel was not modified.
- Admin Panel was not modified.
- Database schema/migrations were not modified.
- No destructive command was used.
- No favorites, OTP/login, subcategory filtering, nearby ranking, suggested store backend integration, or report issue backend integration was implemented.
- Product spelling remains Affario.

## Recommended Next Sprint

Accept Sprint 7.4-Fix after manual mobile verification passes, then proceed to the next User App sprint for authenticated user features or any remaining public browsing polish.
