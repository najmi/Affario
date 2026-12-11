# Sprint 7.16 - Pilot Visual QA Category State + Filter Consistency

## Overall Status

PASS WITH MANUAL QA REQUIRED.

The required category gates were addressed: Home selected category now persists across Flutter Web browser refresh, Offers and Stores category filters use the full approved Affario category list, and category UI continues to use Flutter-rendered `IconData` rather than WebP/SVG/PNG category assets.

## Files Changed

- `apps/user_app/lib/core/models/category_display_config.dart`
- `apps/user_app/lib/core/storage/home_category_store.dart`
- `apps/user_app/lib/core/storage/home_category_store_base.dart`
- `apps/user_app/lib/core/storage/home_category_store_stub.dart`
- `apps/user_app/lib/core/storage/home_category_store_web.dart`
- `apps/user_app/lib/features/home/home_screen.dart`
- `apps/user_app/lib/features/deals/deals_list_screen.dart`
- `apps/user_app/lib/features/stores/stores_list_screen.dart`
- `apps/user_app/lib/features/search/search_screen.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_16_PILOT_VISUAL_QA_CATEGORY_STATE_FILTER_CONSISTENCY_REPORT.md`

## Acceptance Gate A - Home Selected Category Persistence

Status: PASS pending manual browser QA.

Home now restores the selected category after Flutter Web browser refresh.

Behavior:

- Selecting `مقاهي` writes the category key to web localStorage.
- Refreshing the browser restores `مقاهي` and reloads filtered offers.
- Selecting `مطاعم` persists and restores `مطاعم`.
- Selecting `الكل` clears the saved key.
- If a saved category key is invalid, Home falls back safely to `الكل`.

## Persistence Method

Method used: web localStorage through a small conditional storage abstraction.

Files:

- `home_category_store.dart`
- `home_category_store_base.dart`
- `home_category_store_stub.dart`
- `home_category_store_web.dart`

Storage key:

```text
affario.home.selectedCategoryKey
```

Native/non-web fallback is no-op, so this does not affect Android secure auth storage or public browsing.

## Acceptance Gate B - Offers Full Category Filter

Status: PASS pending manual QA.

Offers category picker now uses the centralized approved category display list instead of showing only currently seeded backend category names.

The selected filter label uses the approved display label, for example:

- `مقاهي`
- `مطاعم`
- `تسوق يومي`

Backend category IDs are preserved. No fake IDs are sent.

## Acceptance Gate C - Stores Full Category Filter

Status: PASS pending manual QA.

Stores category picker now uses the same approved category display list and display-to-backend mapping as Offers.

The selected filter label uses approved display labels, for example:

- `خدمات`
- `مقاهي`
- `ترفيه وتجارب`

Store search, store filtering, store card tap, and no-result states were preserved.

## Search Suggestion Consistency

Search category suggestions already used the approved central category list from Sprint 7.15-Icons-Rebuild.

Preserved:

- search parsing
- debounce
- Tripoli/default search behavior
- Benghazi safety
- public backend search calls

## Final Approved Category List

1. `الكل`
2. `مقاهي`
3. `مطاعم`
4. `تسوق يومي`
5. `صحة وصيدليات`
6. `جمال وعناية`
7. `حلويات ومخابز`
8. `ملابس وأناقة`
9. `إلكترونيات`
10. `موبايل وكمبيوتر`
11. `أجهزة منزلية`
12. `للبيت`
13. `خدمات`
14. `سيارات`
15. `رياضة ولياقة`
16. `ترفيه وتجارب`
17. `تعليم ودورات`
18. `حيوانات أليفة`

## Display-To-Backend Mapping

Temporary MVP mapping is config-driven through aliases:

- `مقاهي` -> backend `مطاعم ومقاهي`
- `مطاعم` -> backend `مطاعم ومقاهي`
- `حلويات ومخابز` -> backend `مطاعم ومقاهي`
- `تسوق يومي` -> backend `تسوق`
- `صحة وصيدليات` -> backend `صحة/صيدليات` if present, otherwise `تسوق`
- `جمال وعناية` -> backend `جمال/عناية` if present, otherwise `تسوق`
- `ملابس وأناقة` -> backend `تسوق`
- `إلكترونيات` -> backend `تسوق`
- `موبايل وكمبيوتر` -> backend `تسوق`
- `أجهزة منزلية` -> backend `تسوق`
- `للبيت` -> backend `تسوق`
- `خدمات` -> backend `ترفيه وخدمات`
- `سيارات` -> backend cars if present, otherwise `ترفيه وخدمات`
- `رياضة ولياقة` -> backend `ترفيه وخدمات`
- `ترفيه وتجارب` -> backend `ترفيه وخدمات`
- `تعليم ودورات` -> backend `ترفيه وخدمات`
- `حيوانات أليفة` -> backend `ترفيه وخدمات`

## Categories Temporarily Sharing Backend IDs

Expected during MVP:

- `مقاهي`, `مطاعم`, and `حلويات ومخابز` may share the food backend category.
- Shopping-related categories may share the shopping backend category.
- Services/entertainment/fitness/education/pets may share the entertainment/services backend category.

This is intentional until backend/admin category taxonomy becomes more granular.

## Old/Hybrid Labels Removal

Old combined labels are no longer used as picker option labels in Offers/Stores:

- `مطاعم ومقاهي`
- `تسوق`
- `ترفيه وخدمات`

They remain only as internal aliases for safe backend mapping.

## Flutter Icon System Preservation

Preserved:

- Flutter `IconData`
- pastel circular backgrounds
- Flutter-rendered cards and Arabic labels
- no raster category icon runtime path

## Category Asset Runtime Confirmation

Scoped searches found no runtime use of:

- `assets/icons/categories`
- `cat_*.webp`
- `Image.asset`
- `flutter_svg`
- `SvgPicture`
- `.svg`
- `.webp`

## Pilot Visual QA Fixes Made

- Offers/Stores picker rows now show approved category icons and labels.
- Selected filter labels use the approved display label.
- Home `عرض كل الفئات` now clears the persisted category by using the same `الكل` handler.

No broad redesign was performed.

## Deprecated `Color.value` Fix Status

Fixed in:

- `home_screen.dart`
- `search_screen.dart`

`config.iconColor.value` was replaced with:

```dart
config.iconColor.toARGB32()
```

## Remaining Analyzer Info/Warnings

`flutter analyze` timed out in Codex after 90 seconds, so final analyzer status must be confirmed locally.

Expected known unrelated info:

- `dart:html` deprecation in existing web token storage.

The new Home category web store includes a narrow ignore for `dart:html` deprecation/Flutter web library usage because it follows the existing localStorage pattern for Flutter Web persistence.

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
- No mojibake
- No broken icons
- No image category assets

## Commands Run

- `Get-Content` on the sprint attachment.
- `rg` inspections for:
  - `Color.value`
  - rejected image category asset references
  - old combined labels in picker code
  - Home category persistence wiring
  - mojibake markers
- `flutter analyze`
  - Result: timed out after 90 seconds.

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

4. Home persistence QA:

- Select `مقاهي`.
- Refresh browser.
- Confirm `مقاهي` remains selected.
- Select `مطاعم`.
- Refresh browser.
- Confirm `مطاعم` remains selected.
- Select `الكل`.
- Refresh browser.
- Confirm `الكل` remains selected.
- Confirm offers still load.
- Confirm category row still scrolls.

5. Offers filter QA:

- Open Offers.
- Open category filter.
- Confirm full approved list appears.
- Confirm old labels do not appear:
  - `مطاعم ومقاهي`
  - `تسوق`
  - `ترفيه وخدمات`
- Select `مقاهي`.
- Confirm selected filter says `مقاهي`.
- Select `مطاعم`.
- Confirm selected filter says `مطاعم`.
- Select `تسوق يومي`.
- Confirm selected filter says `تسوق يومي`.
- Confirm no crash.

6. Stores filter QA:

- Open Stores.
- Open category filter.
- Confirm full approved list appears.
- Confirm old labels do not appear.
- Select `خدمات`.
- Confirm selected filter says `خدمات`.
- Select `مقاهي`.
- Confirm selected filter says `مقاهي`.
- Open a store card.
- Confirm no crash.

7. Search QA:

- Open Search.
- Verify suggestions if visible.
- Test:
  - `50%`
  - `50`
  - `قهوة`
  - `قهوة 50% طرابلس`
  - `50% قهوة بنغازي`

8. Visual QA:

- No white square.
- No raster icons.
- No WebP/SVG/PNG category icons.
- No overflow.
- No mojibake.
- No raw JSON.
- No broken icons.
- No bottom nav content overlap.

## Known Limitations

- Backend category taxonomy is still broader than the approved UI taxonomy, so some display categories intentionally share backend IDs.
- Home category persistence currently targets Flutter Web browser refresh via localStorage. Native category preference persistence is no-op until needed.
- Local `flutter analyze` is required because the Codex run timed out.

## Scope Compliance

- Backend not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- Database not modified.
- No packages added.
- No generated image icons used.
- No SVG runtime package used.
- No WebP/PNG category assets used at runtime.
- Search logic not changed.
- Favorites/auth not changed.
- Secure storage preserved.
- No destructive commands used.
- Product spelling remains Affario.

## Recommended Next Sprint

`Sprint 7.17 - Pilot Device QA Bug Triage + Final Pre-Pilot Cleanup`
