# Sprint 7.15-Icons-Rebuild - Production Flutter Category Icon System

## Overall Status

PASS WITH MANUAL QA REQUIRED.

The rejected WebP category icon runtime approach was removed from the User App UI. Category cards now use a centralized Flutter `IconData`-based category visual system with pastel circular backgrounds, consistent sizing, and approved category labels.

## Files Changed

- `apps/user_app/lib/core/models/category_display_config.dart`
- `apps/user_app/lib/core/widgets/category_card.dart`
- `apps/user_app/lib/features/home/home_screen.dart`
- `apps/user_app/lib/features/deals/deals_list_screen.dart`
- `apps/user_app/lib/features/stores/stores_list_screen.dart`
- `apps/user_app/lib/features/search/search_screen.dart`
- `apps/user_app/pubspec.yaml`
- `docs/archive/sprint-reports/user_app/SPRINT_7_15_ICONS_REBUILD_FLUTTER_SYSTEM_REPORT.md`

## Old Rejected Asset Approach

Sprint 7.15-Assets loaded category icons through `Image.asset` from:

```text
assets/icons/categories/
```

That approach was rejected visually because some icons could appear as raster/image blocks, including visible white-square risks and inconsistent image quality.

This sprint removes runtime category icon image usage.

## New Flutter Icon System Summary

New central config:

```text
apps/user_app/lib/core/models/category_display_config.dart
```

It defines:

- category key
- Arabic label
- Material `IconData`
- pastel background color
- icon color
- aliases for backend/internal mappings
- filter options for Offers/Stores category sheets

`CategoryCard` now renders:

- Flutter white card
- pastel circular icon background
- centered Flutter `Icon`
- Arabic label below
- selected/unselected border/shadow state

No image decoding is used for category icons.

## Final Category-to-Icon Mapping

- `الكل` -> `Icons.grid_view_rounded`
- `مقاهي` -> `Icons.local_cafe_outlined`
- `مطاعم` -> `Icons.restaurant_menu_outlined`
- `تسوق يومي` -> `Icons.shopping_basket_outlined`
- `صحة وصيدليات` -> `Icons.local_pharmacy_outlined`
- `جمال وعناية` -> `Icons.spa_outlined`
- `حلويات ومخابز` -> `Icons.cake_outlined`
- `ملابس وأناقة` -> `Icons.checkroom_outlined`
- `إلكترونيات` -> `Icons.headphones_outlined`
- `موبايل وكمبيوتر` -> `Icons.devices_outlined`
- `أجهزة منزلية` -> `Icons.kitchen_outlined`
- `للبيت` -> `Icons.chair_outlined`
- `خدمات` -> `Icons.support_agent_outlined`
- `سيارات` -> `Icons.directions_car_outlined`
- `رياضة ولياقة` -> `Icons.fitness_center_outlined`
- `ترفيه وتجارب` -> `Icons.local_activity_outlined`
- `تعليم ودورات` -> `Icons.school_outlined`
- `حيوانات أليفة` -> `Icons.pets_outlined`

## Icon Substitutions

- Health uses `Icons.local_pharmacy_outlined`.
- Services uses `Icons.support_agent_outlined`.
- Entertainment uses `Icons.local_activity_outlined`.
- Bakery uses `Icons.cake_outlined`.

No extra icon package was added.

## CategoryCard Rendering Summary

`CategoryCard` no longer calls:

- `Image.asset`
- WebP/SVG asset paths
- generated image icons

It now calls only Flutter `Icon` with config-driven colors and icon data.

Recommended visual style applied:

- pastel circle: 48 px compact
- icon: 25 px compact
- clean flat 2D look
- no generated/raster icon
- no white-square image risk

## Home Category Row Changes

Home now uses the centralized `affarioCategoryVisuals` list for:

- label
- order
- icon key
- color
- backend matching aliases

Preserved:

- all 18 categories
- horizontal scroll
- 4-5 cards visible target
- selected category state
- `الكل`
- selected-category refresh
- educational banner slot
- offers section

## Offers Filter Consistency

Offers category picker now builds approved display options from backend categories.

Examples:

- backend `مطاعم ومقاهي` can safely appear as `مقاهي` and `مطاعم` display options, both preserving the backend category id.
- backend `تسوق` can display as `تسوق يومي`.
- backend `ترفيه وخدمات` can display as `خدمات` and `ترفيه وتجارب` where mapped.

Backend API contracts and category IDs were not changed.

## Stores Filter Consistency

Stores category picker uses the same approved display option builder as Offers.

Preserved:

- store search
- store category filtering through backend category id
- store card tap/detail behavior
- store actions

## Search Suggestion Consistency

Search suggestions now use the same approved category display list for category cards.

Search logic was not changed:

- query parsing preserved
- debounce preserved
- Tripoli/default behavior preserved
- Benghazi safety preserved

## Asset Dependency Cleanup

Runtime category UI no longer references:

- `assets/icons/categories`
- `cat_*.webp`
- `Image.asset`
- SVG runtime packages
- generated poster/contact sheet

`pubspec.yaml` no longer registers:

```yaml
- assets/icons/categories/
```

The physical WebP files were left in the workspace to avoid unnecessary deletion risk, but the runtime UI does not use them.

## Preserved Behavior

Intended preserved behavior:

- Home `الكل`
- Home category filtering
- Home refresh keeps selected category
- Search behavior
- City-aware Tripoli/Benghazi safety
- Favorites
- Login/logout/session
- Android secure storage
- Educational banner slot
- Help & Support
- Bottom navigation
- Public browsing as guest
- No raw JSON/stack traces
- No mojibake in touched strings

## Performance Notes

- No image decoding for category icons.
- No network icons.
- No base64 assets.
- No poster/contact sheet.
- No new packages.
- No animations.
- Category row remains lightweight.

## Commands Run

- `Get-Content` on the sprint request attachment.
- `Get-Content` inspections for Home, Offers, Stores, Search, CategoryCard, and `pubspec.yaml`.
- `rg` searches for:
  - `assets/icons/categories`
  - `cat_*.webp`
  - `Image.asset`
  - `flutter_svg`
  - SVG/WebP runtime references
  - old category labels in user-facing code
  - UTF-8/mojibake markers
- `dart format --output=none ...`
  - Result: timed out after 60 seconds. Verification stopped as instructed.

Not run:

- No Flutter build/APK.
- No backend server.
- No database commands.
- No package install.
- No destructive commands.

## Manual Verification Steps

1. Run:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
flutter analyze
```

2. Start backend:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\backend"
npm.cmd run start:dev
```

3. Start User App Chrome:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
flutter run -d chrome --dart-define=AFFARIO_API_BASE_URL=http://localhost:3000 --dart-define=AFFARIO_MERCHANT_PANEL_URL=http://localhost:3001
```

4. Home visual QA:

- verify category icons are Flutter-rendered and clean.
- verify no white square appears.
- verify no blurry image icons appear.
- verify no generated WebP/SVG icon is used in category cards.
- verify pastel circle + icon style is consistent.
- verify all 18 categories scroll horizontally.
- verify 4-5 categories are visible on normal mobile width.
- verify selected state is clear.
- tap `الكل`.
- tap `مقاهي`.
- refresh while `مقاهي` is selected.
- confirm selected category remains.
- confirm educational banners still appear.
- confirm offers still appear.

5. Offers QA:

- open Offers.
- open category filter.
- verify outdated labels are removed or safely mapped.
- verify `مقاهي` and `مطاعم` appear separately if backend category mapping exists.
- verify filter still works.
- verify latest/popular/ending soon chips still work.

6. Stores QA:

- open Stores.
- open category filter.
- verify approved category names are used.
- verify old combined labels are removed or safely mapped.
- verify store cards still open.

7. Search QA:

- open Search.
- verify category suggestions are consistent.
- test:
  - `50%`
  - `50`
  - `قهوة`
  - `قهوة 50% طرابلس`
  - `50% قهوة بنغازي`

8. Favorites/auth smoke QA:

- save/remove favorite.
- login/logout if practical.
- confirm no crash.

9. Visual regression:

- no overflow.
- no mojibake.
- no raw JSON.
- no broken icons.
- no giant poster/contact sheet.
- no white square.

## Known Limitations

- Physical WebP files remain in `assets/icons/categories/`, but they are not registered or used at runtime.
- Backend category taxonomy is still broader than the approved MVP display taxonomy, so some display options may share the same backend category id temporarily.
- Manual `flutter analyze` is required because Codex formatting timed out.

## Scope Compliance

- Backend not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- Database not modified.
- No packages added.
- No generated image icons used.
- No SVG runtime package used.
- No poster/contact sheet used.
- Search logic not changed.
- Favorites/auth not changed.
- Secure storage preserved.
- No destructive commands used.
- Product spelling remains Affario.

## Recommended Next Sprint

`Sprint 7.16 - Pilot Visual QA Fixes + Category Mapping Follow-Up`
