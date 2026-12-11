# Sprint 7.3 - Home Category UX Polish + All Categories Entry

## 1. Overall Status

Status: **PASS - CODE PATCH READY FOR MANUAL VERIFICATION**

This sprint adds a UI-only `الكل` category entry to the Home category row and reduces Home category card density so more cards are visible on typical phone widths.

## 2. Files Changed

- `apps/user_app/lib/features/home/home_screen.dart`
- `apps/user_app/lib/core/widgets/category_card.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_3_HOME_CATEGORY_UX_POLISH_ALL_ENTRY_REPORT.md`

## 3. Where `الكل` Was Added

`الكل` was added in `HomeScreen` as a UI-only `MockCategory`:

- label: `الكل`
- icon key: `grid`
- no backend category id
- appears as the first item in the Home category row

Because the row is wrapped in RTL directionality, the first item appears at the start of the RTL row.

## 4. How `الكل` Clears Category Filtering

Tapping `الكل` calls `_selectAllCategories()`.

Behavior:

- clears `_selectedCategoryId`
- calls `_api.fetchOffers()` without `categoryId`
- updates Home offers with all public offers
- marks `الكل` selected when no category is active

The `الكل` item is filtered as a UI-only control so a future backend category with the same label does not render as a duplicate in the Home row.

## 5. Category Card Size Changes

Changed only Home category row density:

- Home category row height changed from `130` to `112`.
- Home card width calculation changed from roughly 3-card density to about 4-card density:
  - previous: `((maxWidth - 24) / 3.25).clamp(104.0, 122.0)`
  - new: `((maxWidth - 30) / 4.05).clamp(78.0, 94.0)`
- Category row spacing changed from `12` to `10`.

`CategoryCard` now supports a `compact` mode:

- smaller icon container
- smaller padding
- two-line Arabic labels allowed in compact mode
- selected/unselected border style preserved
- existing non-compact uses elsewhere are preserved

## 6. Existing `categoryId` Filtering Preserved

Real backend categories still use their real IDs.

Tapping a real category still calls:

- `_api.fetchOffers(categoryId: category.id)`

No change was made to Home category filtering semantics.

## 7. Subcategory Filtering Not Implemented

Confirmed:

- No subcategory UI was added.
- No `subcategoryId` is sent from Home.
- Existing `subcategoryId` public offers guardrail remains in `PublicApiService`.

## 8. Sprint 7.2 Search/Filter Behavior Preserved

This sprint did not modify:

- Search screen real public search.
- Offers tab real search/filter/sort behavior.
- Stores tab real search/category filter behavior.
- Public image mapping.
- Offer detail or store detail navigation.

## 9. Known Limitations / TODOs

- Subcategory public filtering remains deferred.
- Maps/location remain future sprint.
- Favorites/OTP remain future sprint.
- Native/provider share remains future sprint.
- iPhone physical testing remains pending.
- No automated visual verification was run in this sprint.

## 10. Commands Run

Read-only inspection commands only:

- `Get-Content` on the attached sprint brief.
- `Get-Content` on Home and category card files.
- `rg` searches for category flow, `categoryId`, `subcategoryId`, and report existence.
- `Get-ChildItem` to check whether this report already existed.

No Flutter tests, builds, dev servers, APK builds, package installs, backend commands, Prisma commands, or destructive commands were run.

## 11. Manual Verification Steps

Start backend:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\backend"
npm.cmd run start:dev
```

Run User App in Chrome:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
flutter run -d chrome --dart-define=AFFARIO_API_BASE_URL=http://localhost:3000 --dart-define=AFFARIO_MERCHANT_PANEL_URL=http://localhost:3001
```

Manual checks:

- Home starts normally.
- Category row includes `الكل`.
- Around 4 category cards are visible per phone screen width.
- Category cards remain readable and not cramped.
- Tapping `الكل` clears category filtering and shows all offers.
- Tapping a real category still filters by `categoryId`.
- Offer cards and images still load.
- Search/filter behavior from Sprint 7.2 still works.
- No `subcategoryId` is sent to public offers.
- Arabic RTL layout remains clean.

## 12. Scope Compliance

Confirmed:

- Backend was not modified.
- Merchant Panel was not modified.
- Admin Panel was not modified.
- Database schema/migrations were not modified.
- No packages were added.
- No subcategory filtering was implemented.
- No favorites, OTP/login, maps/location, or native share work was added.
- No destructive command was used.
- Product spelling remains **Affario**.

## 13. Recommended Next Sprint

Recommended next sprint: **Sprint 7.4 - Store Actions, Share, and Maps MVP Behavior**

Rationale:

- Home category UX is now cleaner.
- Public search/filter integration is already in place.
- Remaining visible user-app buttons around store actions, maps, and share still need MVP-real behavior or firmer deferred handling.

