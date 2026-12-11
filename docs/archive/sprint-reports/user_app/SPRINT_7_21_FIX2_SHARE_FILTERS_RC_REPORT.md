# Sprint 7.21-Fix2 - RC Share Dismiss + Filter Truthfulness + Area Filter Fix

## 1. Overall Status

PASS WITH MANUAL QA REQUIRED.

The focused RC blockers were addressed in the Flutter User App only:

- Shared app-controlled share sheet outside-tap dismissal was fixed.
- Store/Offer/Menu share now use the same dismissible shared modal behavior.
- Unsupported active `popular` offer sort was removed from the pilot UI.
- `ending_soon` remains available because it is wired to the existing public offers sort parameter.
- Area filter now opens a real area picker in Offers and Stores and filters loaded results by known area text.

No backend, database, panel, dependency, auth/session, favorites, search alias, or category taxonomy changes were made.

## 2. Files Changed

- `apps/user_app/lib/core/widgets/share_options_sheet.dart`
- `apps/user_app/lib/features/deals/deals_list_screen.dart`
- `apps/user_app/lib/features/stores/stores_list_screen.dart`
- `apps/user_app/lib/core/utils/pilot_area_filter.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_21_FIX2_SHARE_FILTERS_RC_REPORT.md`

## 3. Root Cause: Menu Share Affario Not Dismissing

The shared share sheet was configured as dismissible, but its builder returned a full-screen transparent `LayoutBuilder`/`Align` wrapper. That transparent child could receive taps across the screen, preventing outside/background taps from reaching the modal barrier.

## 4. Root Cause: Store Share Outside Tap Not Closing

Store share used the same shared share sheet component, so it inherited the same full-screen transparent wrapper issue.

## 5. Share Dismiss Fix Summary

The shared share sheet now returns a content-height bottom sheet constrained by max height, instead of a full-screen transparent child.

Preserved:

- `isDismissible: true`
- `enableDrag: true`
- `useRootNavigator: true`
- existing share UI
- existing copy/share placeholder behavior

Expected result:

- Menu Share Affario closes by outside tap and drag.
- Store share closes by outside tap and drag.
- Offer share uses the same shared component and should keep working.

## 6. Offers Filter Audit

Visible Offers filters after this patch:

- `الأحدث`: functional, sends `sort=latest`.
- `ينتهي قريباً`: functional path, sends `sort=ending_soon` to the public offers API.
- `الأعلى خصماً`: deferred with clear message.
- `قريب منك`: deferred with clear message.
- `الفئة`: functional category picker.
- `المنطقة`: functional local area picker/filter.

Removed/hidden:

- `الأكثر شيوعاً`: removed because the UI does not have a trustworthy popularity metric for pilot sorting. No fake popularity behavior remains.

## 7. Stores Filter Audit

Visible Stores filters after this patch:

- `الفئة`: functional category picker.
- `المنطقة`: functional local area picker/filter.

Deferred quick chips:

- `قريب منك`
- `لديه عروض`
- `مميز`
- `الأكثر متابعة`

These still show a clear deferred message: `سيتم تفعيل هذا الفلتر لاحقاً`.

## 8. Functional Filters

- Offers latest sort.
- Offers ending-soon sort.
- Offers category filter.
- Offers area filter.
- Stores category filter.
- Stores area filter.

## 9. Disabled/Hidden Filters

- Offers popularity sort was hidden because no reliable popularity metric is available in the current app layer.
- Offers highest-discount and near-me chips remain deferred.
- Stores near-me, has-offers, featured, and most-followed chips remain deferred.

## 10. Ending Soon Behavior

`ينتهي قريباً` remains active and sends `sort=ending_soon` through the existing `PublicApiService.fetchOffers(sort: ...)` path.

No client-side fake sorting was added.

## 11. Most Popular Behavior

`الأكثر شيوعاً` was removed from the active Offers filter row for pilot because there is no reliable client-side popularity/views/saves metric to sort by.

## 12. Area Filter Behavior in Offers

Offers now open a pilot-safe area picker. Selecting an area filters loaded offers by known area text using:

- `deal.area`
- `deal.locationAddress`

Matching is normalized and contains-based for known area names only.

## 13. Area Filter Behavior in Stores

Stores now open the same pilot-safe area picker. Selecting an area filters loaded stores by:

- `store.area`
- `store.address`

Matching is normalized and contains-based for known area names only.

## 14. No Fake Filter Behavior Confirmation

- Unsupported popularity sorting is no longer visible as an active choice.
- Area filter now changes visible results or shows a valid empty state.
- Deferred quick filters show a clear future-availability message.

## 15. Flutter Analyze Result

Attempted:

```powershell
flutter analyze
```

Result: TIMEOUT after approximately 181 seconds in `apps/user_app`.

No analyzer output was available before timeout. Manual rerun is required.

## 16. Commands Run

```powershell
rg -n "showModalBottomSheet|Timer|Duration\(|Suggest|suggest|store suggestion|suggest-store|suggestStore|اقترح|رشح|شارك Affario" apps/user_app/lib/features apps/user_app/lib/core
rg -n "ينتهي|شيوع|الأكثر|area|منطقة|filter|Filter|sort|Sort|ChoiceChip|FilterChip|showModalBottomSheet" apps/user_app/lib/features/deals/deals_list_screen.dart apps/user_app/lib/features/stores/stores_list_screen.dart apps/user_app/lib/features/search/search_screen.dart
dart format apps/user_app/lib/core/widgets/share_options_sheet.dart apps/user_app/lib/features/deals/deals_list_screen.dart apps/user_app/lib/features/stores/stores_list_screen.dart apps/user_app/lib/core/utils/pilot_area_filter.dart
flutter analyze
rg -n "popular|الأكثر شيوعاً|DropdownButtonFormField|pilotAreaFilterOptions|matchesPilotArea|isDismissible: true|enableDrag: true|useRootNavigator: true|Duration\(seconds: 10\)" apps/user_app/lib/features/deals/deals_list_screen.dart apps/user_app/lib/features/stores/stores_list_screen.dart apps/user_app/lib/core/widgets/share_options_sheet.dart apps/user_app/lib/core/utils/pilot_area_filter.dart apps/user_app/lib/features/home/home_screen.dart
rg -n "Image\.asset|flutter_svg|assets/icons/categories|<single-f spelling variants>" apps/user_app/lib/features/deals/deals_list_screen.dart apps/user_app/lib/features/stores/stores_list_screen.dart apps/user_app/lib/core/widgets/share_options_sheet.dart apps/user_app/lib/core/utils/pilot_area_filter.dart
rg -n "_AreaPickerSheet|_areaLabel|سيتم تفعيل هذا الفلتر لاحقاً|ينتهي قريباً|الأعلى خصماً|قريب منك" apps/user_app/lib/features/deals/deals_list_screen.dart apps/user_app/lib/features/stores/stores_list_screen.dart
```

`dart format` timed out after approximately 121 seconds.
`flutter analyze` timed out after approximately 181 seconds.

## 17. Manual QA Checklist

- Run `flutter analyze`.
- Open Menu.
- Open Share Affario.
- Tap outside/background; confirm it closes.
- Open Share Affario again.
- Drag down; confirm it closes.
- Open Store details.
- Tap store share.
- Tap outside/background; confirm it closes.
- Open store share again.
- Drag down; confirm it closes.
- Open offer share if available; confirm outside tap and drag close.
- Open Offers filters.
- Test `ينتهي قريباً`.
- Confirm it changes order/results if active.
- Confirm `الأكثر شيوعاً` is not shown as an active fake sort.
- Test area filter in Offers.
- Confirm it filters results or shows a valid empty state.
- Test area filter in Stores.
- Confirm it filters results or shows a valid empty state.
- Confirm Offers category filter still has all 18 categories.
- Confirm Stores category filter still has all 18 categories.
- Search كافيه.
- Search ملابس.
- Search 10%.
- Confirm no raw JSON/null/mojibake/broken icons.

## 18. Known Limitations

- Area filtering depends on public API/store/offer location text containing known area names.
- Near-me/distance ranking remains deferred because Sprint scope forbids new location features and backend changes.
- Popularity sorting remains deferred until a reliable public metric exists.
- Flutter tooling timed out in Codex and must be rerun manually.

## 19. Scope Compliance

- Backend not modified.
- Database not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- No packages added.
- No dependency upgrades.
- No auth/session/storage changes.
- No favorites logic changes.
- No search smart expansion.
- No category taxonomy changes.
- No destructive commands.
- Product spelling remains Affario.

## 20. Final Recommendation

Ready for manual RC QA. Sprint 7.21 can be accepted if manual share-dismiss, filter, area-filter, and analyzer checks pass.

