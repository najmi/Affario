# Sprint 7.15 - Home Visual Polish + Clear Category System + Educational Banner + Help

## Overall Status

PASS WITH MANUAL QA REQUIRED.

The User App Home now uses a clearer 18-item MVP category system, lightweight flat category cards inspired by the attached reference, educational banners in the existing promo slot, and a new Help & Support menu entry/screen.

## Files Changed

- `apps/user_app/lib/features/home/home_screen.dart`
- `apps/user_app/lib/core/widgets/category_card.dart`
- `apps/user_app/lib/features/menu/menu_screen.dart`
- `apps/user_app/lib/features/menu/help_support_screen.dart`
- `apps/user_app/lib/app/router/app_routes.dart`
- `apps/user_app/lib/app/affario_app.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_15_HOME_VISUAL_POLISH_CLEAR_CATEGORY_SYSTEM_EDUCATIONAL_BANNER_HELP_REPORT.md`

## Attached Reference Usage

- The attached category poster was used only as visual inspiration.
- It was not imported into the app.
- It was not cropped.
- It was not added to `pubspec.yaml`.
- No heavy PNG/JPG category assets were added.
- No remote icons were added.

## Category System Implemented

Home now renders this MVP order in one horizontal row:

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

Mapping approach:

- Home keeps a fixed display list for clear MVP meaning.
- Each display category tries to map safely to existing backend categories by Arabic label, slug-like icon key, and aliases.
- If a category maps to a backend category, tapping it calls `/public/offers?categoryId=...`.
- If no safe backend mapping exists, tapping it selects the card and shows the existing empty-offers state without sending a fake category id.
- This avoids backend/schema changes and avoids fake results.

Potential unmapped categories depend on current backend seed data. They are expected until backend/admin category management catches up with the full MVP taxonomy.

## Icon System Implemented

Design direction:

- Flat 2D.
- Clean Material outline icons where available.
- Soft pastel circular background behind each icon.
- White rounded cards.
- Light border/shadow.
- Arabic labels.
- No 3D, no animation, no remote assets.

Implementation approach:

- Reused the existing `CategoryCard` widget.
- Expanded its local icon mapping for all MVP categories.
- Added a small custom painted services icon for a broad faceless cap worker.

Confirmations:

- Health icon uses a neutral medication/bottle style and no medical cross.
- Services icon is a faceless cap worker, with no facial details, no wrench, and no tool in hand.

## Home Horizontal Scroll Behavior

- Home keeps one horizontal category row.
- No large grid was added.
- Cards target about 4 to 5 visible items on normal mobile width.
- Remaining categories are reachable by horizontal scroll.
- `الكل` remains first.
- Selected state is clearer through border/shadow color.
- `عرض كل الفئات` remains a small reset/refresh action; no full categories page was added.

## Subcategory Chips

Deferred.

Reason:

- Backend-safe public subcategory filtering is not confirmed for the current User App public offers flow.
- The app previously guarded against unsafe `subcategoryId` behavior.
- Showing static chips without real filtering would be misleading.

## Educational Ad Banner Slot

The existing Home promo/ad carousel is reused as an early-launch educational banner slot.

Banners added:

1. `اكتشف العروض القريبة منك`
   - `تابع أفضل عروض المتاجر والمقاهي والخدمات في مكان واحد.`
   - CTA: `ابدأ التصفح`
2. `اختر الفئة التي تهمك`
   - `مقاهي، مطاعم، تسوق، صحة، جمال وأكثر... اختصر وقت البحث.`
   - CTA: `استكشف الفئات`
3. `احفظ وشارك عروضك`
   - `احفظ العروض المفضلة وشاركها مع أصدقائك بسهولة.`
   - CTA: `جرّب المفضلة`

Performance approach:

- Flutter widgets only.
- No image assets.
- No remote content.
- Same existing banner slot/carousel structure.

## Help & Support

Added menu entry:

- `المساعدة والدعم`

Added a lightweight local Help & Support screen with:

- كيف أبحث عن عرض؟
- كيف أختار الفئة؟
- كيف أحفظ عرضاً؟
- كيف أشارك عرضاً؟
- كيف أغيّر المدينة أو المنطقة؟
- كيف أقترح متجر؟
- تواصل معنا

No backend support ticketing or chat was added.

## Preserved Behavior

Intended preserved behavior:

- Home `الكل` consistency.
- Home selected category refresh.
- Search behavior and city-aware safety.
- Favorites immediate sync.
- Favorites parallel loading.
- Refresh throttle.
- Login/logout/session.
- Android secure storage.
- Public browsing as guest.
- No raw JSON/stack traces.
- No mojibake in touched user-facing strings.

## Performance Notes

- No heavy category images.
- No large assets.
- No remote category icons.
- No packages added.
- No animations added.
- Category row remains a lightweight horizontal `ListView`.

## Future Admin Category Ordering Note

Future sprint:

`Admin Category Ordering + Seasonal Home Control`

Future scope:

- Admin can manually sort category order.
- Admin can choose which categories appear first on Home.
- Admin can enable/disable Home category visibility without deleting categories.
- Admin can set seasonal priority, such as Ramadan, Eid, or back-to-school.
- User App consumes categories in admin-defined order.
- Backend/API support required.

## Future Search No-Result Suggestions Note

Future UX only, not implemented now.

When search returns no results, the app should later suggest related offers or stores:

- no coffee result -> suggest cafes/restaurants
- no 50% result -> suggest nearby discounts
- no Benghazi result -> suggest latest Benghazi offers when city data exists
- no exact result -> suggest popular stores/latest offers

## What Was Not Changed

- Backend not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- Database/migrations not modified.
- No packages added.
- No heavy images added.
- No remote icons added.
- Attached image not imported as an asset.
- No admin ordering implemented.
- Search suggestions not implemented.
- Secure storage preserved.
- No GPS/location permissions added.
- No Flutter APK/build run.
- No destructive commands used.

## Commands Run

- `Get-Content` on the sprint attachment.
- `Get-Content` / `rg --files` inspections for Home, menu, router, widgets, API, and app files.
- `rg` checks for mojibake markers in touched files.
- `rg` checks confirming Help route/menu wiring and preserved storage/refresh references.
- `dart format --output=none ...` on touched files.
  - Result: timed out after 60 seconds. Stopped verification as instructed.

No `flutter analyze` was run after the format timeout.

## Manual Verification Steps

1. Run:
   ```powershell
   cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
   flutter analyze
   ```
2. Start backend.
3. Start User App Chrome.
4. Home:
   - verify category row shows the new 18 categories.
   - verify horizontal scroll works.
   - verify around 4-5 cards visible on normal mobile width.
   - verify selected category state.
   - verify `الكل` consistency.
   - select `مقاهي`, refresh, selected category remains.
   - verify Home is not overcrowded.
5. Search:
   - `50%`
   - `قهوة`
   - `قهوة 50% طرابلس`
   - `50% قهوة بنغازي`
6. Banners:
   - verify educational banners appear in the promo slot.
   - verify they do not take excessive vertical space.
   - verify content is readable.
7. Help:
   - open menu.
   - tap `المساعدة والدعم`.
   - verify help sections.
8. Favorites:
   - save/remove offer still works.
9. Login/logout:
   - still works.
10. Visual:
   - no mojibake.
   - no overflow.
   - category icons are readable.
   - health icon has no cross.
   - services icon is broad and not repair-only.
   - attached image is not visible as a single poster/image in the app.

## Known Limitations

- Some display categories may be unmapped until backend category taxonomy expands.
- Unmapped categories intentionally show empty offers rather than fake results.
- Subcategory chips are deferred until public filtering support is safe.
- Educational banners are local/static; admin banner management is future work.

## Recommended Next Sprint

`Sprint 7.16 - Pilot Visual QA Fixes + Category Mapping Follow-Up`
