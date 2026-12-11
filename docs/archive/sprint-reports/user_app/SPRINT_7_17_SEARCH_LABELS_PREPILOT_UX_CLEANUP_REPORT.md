# Sprint 7.17 - Search Logic + User-Facing Category Labels + Pre-Pilot UX Cleanup

## Overall Status

PASS WITH VERIFICATION GAP

The focused User App patch is implemented. Flutter tooling was attempted, but `flutter analyze` timed out in this Codex environment after 120 seconds, so final analyzer verification is left for local/manual run.

## Files Changed

- `lib/core/models/category_display_config.dart`
- `lib/core/models/search_intent.dart`
- `lib/core/utils/city_search_query.dart`
- `lib/core/api/public_browsing_adapters.dart`
- `lib/features/deals/deals_list_screen.dart`
- `lib/features/stores/stores_list_screen.dart`
- `lib/features/search/search_screen.dart`
- `lib/features/favorites/favorites_screen.dart`

## Discount Search Threshold

Added `SearchIntent` parsing for explicit percent searches:

- `10%`
- `%10`
- `١٠٪`
- `٪١٠`
- spaced forms such as `10 %` and `% 10`

When a percent sign is present, the number is treated as a minimum discount threshold. Results are filtered so offer discount labels must be greater than or equal to the requested percent.

Numeric-only search such as `10` remains regular text search behavior and is not aggressively converted into a discount threshold.

## Category Alias Mapping

Added centralized aliases in `category_display_config.dart` for natural search terms, including:

- قهوة / كافيه -> مقاهي
- مطعم / أكل -> مطاعم
- سوبرماركت / بقالة / مواد غذائية / منظفات -> تسوق يومي
- ملابس / أحذية / شنط -> ملابس وأناقة
- موبايل / هاتف / لابتوب / كمبيوتر -> موبايل وكمبيوتر
- سماعات / تلفزيون -> إلكترونيات
- غسالة / ثلاجة / فرن / مكيف -> أجهزة منزلية
- أثاث / ديكور / مفروشات -> للبيت

The app uses backend category IDs only when they can be matched from `/categories`; no fake backend IDs were introduced.

## User-Facing Label Cleanup

Card/category display mapping now routes raw backend category labels through approved user-facing labels.

Legacy labels such as `تسوق`, `مطاعم ومقاهي`, and `ترفيه وخدمات` remain only as internal aliases and are mapped to approved labels before display where this patch touches cards, stores, search results, and favorite category chips.

## No-Results UX

Updated empty states for:

- Offers
- Stores
- Search

Search/filter empty states now offer `إزالة الفلاتر` or `عرض الكل` where practical, while valid empty results remain separate from network/backend errors.

## Placeholder Styling

Updated search input hint styling in Offers, Stores, and Search screens to use a lighter muted color while preserving typed text readability.

## Sprint 7.16 Preservation

Preserved Sprint 7.16 behavior:

- Central category display configuration remains the source of category icons/labels.
- Flutter `IconData` category icons are still used.
- No category image assets or asset registration were added.
- Home category persistence was not changed.

## Commands Run

- `dart format ...` attempted twice and timed out.
- `flutter analyze` attempted and timed out after 120 seconds.
- `rg` checks were run for mojibake/legacy strings and category mapping paths.

## Manual QA Steps

1. Run `flutter analyze`.
2. Run the User App in Chrome.
3. Search `10%`, `%10`, `١٠٪`, and `٪١٠`; verify offers shown meet or exceed the threshold.
4. Search `قهوة طرابلس 10%`; verify city/category/discount intent works together.
5. Search aliases like `ملابس`, `سوبرماركت`, `لابتوب`, `ثلاجة`, and `ديكور`.
6. Confirm cards and filters show approved labels, not `تسوق`, `مطاعم ومقاهي`, or `ترفيه وخدمات`.
7. Confirm valid empty results show readable empty states and clear-filter actions.
8. Confirm Home category persistence and icon rendering still work.

## Scope Compliance

- Backend not modified.
- Database not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- No packages added.
- No image/category icon assets changed.
- No OTP/login/session behavior changed.
- No favorites behavior change intended beyond display label cleanup.
- Affario spelling preserved.

## Known Gaps

- Analyzer could not be completed inside Codex because Flutter tooling timed out.
- Category alias search depends on `/categories` being available to map display aliases to real backend category IDs.

## Final Recommendation

Run local `flutter analyze` and a Chrome smoke test. If they pass, accept Sprint 7.17.
