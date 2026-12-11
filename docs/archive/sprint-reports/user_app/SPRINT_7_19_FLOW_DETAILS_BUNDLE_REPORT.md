# Sprint 7.19 - Deferred 7.18 Fixes + User App Flow & Details Bundle

## Overall Status

FIX APPLIED WITH TOOLING VERIFICATION GAP

The focused User App display and flow polish was applied. `dart format` and `flutter analyze` were attempted, but both timed out in this Codex environment before returning diagnostics.

## Files Changed

- `lib/core/api/public_browsing_adapters.dart`
- `lib/features/home/home_screen.dart`
- `lib/features/deals/deal_details_sheet.dart`
- `lib/features/stores/store_details_screen.dart`

## Deferred 7.18 Banner Timing Fix

The Home educational/banner carousel timer was slowed down.

## Old Banner Timing

Old auto-slide timing found in `home_screen.dart`: 4 seconds.

## New Banner Timing

New auto-slide timing: 6 seconds.

Manual swipe/page behavior and educational banner content were preserved.

## Invalid Text/Mojibake Cleanup

Added shared display sanitization in `public_browsing_adapters.dart` for offer/store display fields.

The sanitizer treats these as invalid display text:

- empty/null/whitespace
- repeated `?`
- text where many visible characters are `?`
- obvious `null` / `undefined`
- raw JSON-like text
- placeholder punctuation-only text

## Invalid Location Fallback

Invalid or missing location/address text now falls back to:

`الموقع غير محدد`

## Valid Text Preservation

The sanitizer does not hide normal Arabic or English text. Valid examples such as `Coffee 20 percent discount` and `Affario active offer` remain visible.

## Offer Details Flow Summary

- Offer detail bottom sheet remains scrollable and closeable.
- Offer detail metadata chips now cap width and ellipsize long text.
- Offer details continue showing title, store name, approved category label, discount/status text, and safe location.
- Share/favorite UI in offer details was preserved.

## Store Details Flow Summary

- Store details app bar title and main store name now use max-line/ellipsis guards.
- Store category/location metadata now has max-line/ellipsis guards.
- The owner-claim button no longer silently does nothing; it shows a safe local Arabic feedback message.
- Store share/favorite/open/contact/map actions were preserved.

## Share Action QA Summary

Existing share buttons were preserved for offers and stores. No new share packages or deep-link architecture were added.

## Favorite Action QA Summary

Favorite buttons and Favorites behavior were not changed. Favorite UI remains wired through existing `FavoriteActionButton`.

## Navigation / Dead-End Cleanup Summary

The store owner-claim action was changed from an empty callback to a safe message, removing a small silent dead end without adding new functionality.

## Details RTL / Spacing Polish Summary

- Offer detail chips now avoid overflow.
- Store detail title and metadata now avoid overflow.
- Existing RTL structure and visual design were preserved.

## Empty-State Regression Confirmation

Sprint 7.18 empty-state recovery behavior was preserved:

- Offers keeps recovery actions.
- Stores keeps recovery actions.
- Search keeps recovery actions.
- Home category-empty state keeps `عرض الكل`.

## Full Category Filter Confirmation

Static count check confirms the central category config still contains 18 approved category entries.

## Search / Category Regression Confirmation

Sprint 7.17 search/category code was not changed in this sprint. Percent threshold, category aliases, approved labels, and Flutter `IconData` category icons were preserved.

## Flutter Analyze Result

`flutter analyze` was run from `apps/user_app` and timed out after 180 seconds. No analyzer pass/fail diagnostics were produced in this environment.

## Commands Run

- `Get-Content`
- `Select-String`
- `rg`
- static category count check
- `dart format ...` on touched files: timed out after 120 seconds
- `flutter analyze`: timed out after 180 seconds

## Manual QA Checklist

- [ ] Run `flutter analyze`.
- [ ] Open Home and observe banner timing.
- [ ] Confirm banner auto-slide is slower, around 6 seconds.
- [ ] Confirm educational banner still exists.
- [ ] Open Offers and confirm `?????? - ????? ????` no longer appears.
- [ ] Confirm invalid location shows `الموقع غير محدد` or is cleanly hidden.
- [ ] Confirm valid Arabic/English text remains visible.
- [ ] Tap an offer card from Home; open details; close/back.
- [ ] Tap an offer card from Offers; open details; close/back.
- [ ] Tap an offer/search result if available; open details; close/back.
- [ ] Tap a store card from Stores; open details; back.
- [ ] Tap a store card from Home/Search if available; open details; back.
- [ ] Test share button where available; confirm no crash.
- [ ] Test favorite button where available; confirm no crash.
- [ ] Open Favorites; confirm empty or saved state is clean.
- [ ] Open Menu -> Help & Support; confirm back works.
- [ ] Navigate all bottom tabs.
- [ ] Trigger Offers no-results; confirm recovery action.
- [ ] Trigger Stores no-results; confirm recovery action.
- [ ] Trigger Search no-results; confirm recovery action.
- [ ] Open Offers category filter; confirm all 18 categories.
- [ ] Open Stores category filter; confirm all 18 categories.
- [ ] Search `كافيه`; confirm `مقاهي` behavior.
- [ ] Search `ملابس`; confirm it does not show `مقاهي`.
- [ ] Search `موبايل`; confirm it does not show `مقاهي`.
- [ ] Search `غسالة`; confirm it does not show `مقاهي`.
- [ ] Search `10%`; confirm threshold.
- [ ] Search `%10`; confirm threshold.
- [ ] Confirm no raw JSON.
- [ ] Confirm no mojibake.
- [ ] Confirm no broken icons.
- [ ] Confirm no null/undefined user-facing text.

## Known Limitations

- Formatter/analyzer tooling timed out inside Codex.
- Manual QA is still required for real tap flows, share sheets, favorites, and browser/device visual inspection.
- This sprint does not add real new share/deep-link infrastructure.

## Scope Compliance

- Backend not modified.
- Database not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- No packages added.
- No dependency upgrades.
- No image category assets.
- No `flutter_svg`.
- No auth/session/storage behavior changes.
- No favorites logic changes.
- No destructive commands.
- Affario spelling preserved.

## Recommended Next Sprint

Run local analyzer and manual Chrome/APK pilot QA. Then proceed with the next pre-pilot stabilization sprint for any remaining screenshot-specific issues.
