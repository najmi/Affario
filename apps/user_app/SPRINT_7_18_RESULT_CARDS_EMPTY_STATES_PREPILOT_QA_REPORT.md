# Sprint 7.18 - Offer/Store Result Cards + Empty-State Recovery + Pre-Pilot Visual QA Cleanup

## Overall Status

FIX APPLIED WITH TOOLING VERIFICATION GAP

The focused User App visual QA cleanup is implemented. `dart format` and `flutter analyze` were attempted, but both timed out in this Codex environment before returning diagnostics.

## Files Changed

- `lib/core/api/public_browsing_adapters.dart`
- `lib/core/widgets/deal_card.dart`
- `lib/core/widgets/store_card.dart`
- `lib/features/deals/deals_list_screen.dart`
- `lib/features/stores/stores_list_screen.dart`
- `lib/features/search/search_screen.dart`
- `lib/features/home/home_screen.dart`

## Offer Card Polish Summary

- Preserved approved category label mapping from Sprint 7.17.
- Added a small gap between offer title content and the favorite button.
- Added max width and ellipsis behavior to the discount badge.
- Added safer metadata wrapping/ellipsis so long location/category/status text does not overflow.
- Kept RTL layout and existing visual design.

## Store Card Polish Summary

- Added safe fallback for empty store initials.
- Added max-line and ellipsis protection for store name and metadata.
- Improved zero active-offer wording from a raw count style to `لا توجد عروض نشطة`.
- Preserved store navigation, favorite, share, and open behavior.

## Expiry/Status Wording Changes

Client-side display wording only:

- Expired: `انتهى العرض`
- Ends today: `ينتهي اليوم`
- Ends tomorrow: `ينتهي غداً`
- Ends within 30 days: `ينتهي خلال X أيام`
- Ends after more than 30 days: `ينتهي لاحقاً`
- Missing/invalid date: `ساري حالياً`

This removes huge day counts such as `ينتهي خلال 1639 أيام` without changing backend dates or offer lifecycle logic.

## Empty-State Recovery Changes

- Offers empty state now uses clearer no-results wording and keeps `إزالة الفلاتر` when search/filter state is active.
- Stores empty state now uses clearer no-results wording and keeps `إزالة الفلاتر` when search/filter state is active.
- Search empty state now uses `لا توجد نتائج مطابقة حالياً`, `جرّب تغيير كلمة البحث أو إزالة الفلاتر`, and keeps `عرض الكل`.
- Home featured offers empty state now offers `عرض الكل` when a selected category has no offers.

## Full Category Filter Preservation

The central category config still contains 18 approved Affario display categories. Offers and Stores filters continue using this config and the Sprint 7.17 backend bucket matching.

Static count check result: 18 category configs.

## Search/Category Regression Confirmation

No search architecture changes were made in this sprint. Sprint 7.17 behavior is preserved:

- Percent threshold parsing remains in `SearchIntent`.
- Category alias mapping remains in `category_display_config.dart`.
- Category icons remain Flutter `IconData`.
- No image category assets or `flutter_svg` were introduced.

## RTL/Spacing Cleanup Summary

- Added bottom padding to Offers, Stores, and Search lists so bottom navigation is less likely to cover the final item.
- Kept existing RTL direction and layout structure.
- Kept Home, Offers, Stores, and bottom navigation design intact.

## Flutter Analyze Result

`flutter analyze` was run from `apps/user_app` and timed out after 180 seconds. No analyzer pass/fail result was produced in this environment.

## Commands Run

- `rg` / `Select-String` / `Get-Content` inspections.
- Static category count check: 18.
- Static scan for category asset regressions: no `Image.asset`, `flutter_svg`, or `assets/icons/categories` usage found in app code/pubspec.
- `dart format ...`: timed out after 120 seconds.
- `flutter analyze`: timed out after 180 seconds.

## Manual QA Checklist

1. Run `flutter analyze`.
2. Open Offers.
3. Search `كافيه`; confirm it behaves as `مقاهي`.
4. Search `ملابس`; confirm it does not show `مقاهي`.
5. Search `موبايل`; confirm it does not show `مقاهي`.
6. Search `غسالة`; confirm it does not show `مقاهي`.
7. Search `10%`; confirm threshold still works.
8. Search `%10`; confirm threshold still works.
9. Open Offers category filter; confirm all 18 categories.
10. Open Stores category filter; confirm all 18 categories.
11. Check offer cards for no overflow, no legacy labels, no huge expiry day count, and a clean discount badge.
12. Check store cards for no overflow, no legacy labels, and aligned buttons.
13. Trigger no-results states and confirm recovery actions.
14. Confirm bottom navigation does not cover the last card.
15. Confirm no raw JSON, mojibake, or broken icons.

## Known Limitations

- Flutter analyzer and formatter could not complete inside Codex due tool timeouts.
- This sprint is visual/display cleanup only; it does not change backend availability, data quality, or offer/store lifecycle rules.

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

Run local analyzer/manual Chrome QA, then proceed to the next pre-pilot stabilization sprint focused on any remaining manual screenshot issues.
