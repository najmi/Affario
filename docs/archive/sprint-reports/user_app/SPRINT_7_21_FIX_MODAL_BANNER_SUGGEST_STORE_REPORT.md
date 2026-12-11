# Sprint 7.21-Fix - RC Modal/Banner Fix + Suggest Store Basic Dropdowns

## 1. Overall Status

PASS WITH MANUAL QA REQUIRED.

The focused RC fixes were applied inside the Flutter User App only:

- Offer details modal is explicitly dismissible by outside tap and drag.
- Home banner auto-slide timing changed from 6 seconds to 10 seconds.
- Shared Affario/share modal is explicitly dismissible by outside tap and drag, and now uses the root navigator to avoid nested tab/sheet context issues.
- Suggest Store now uses dropdown/select controls for city, area, and category.

No backend, database, panel, dependency, auth/session, favorites, search, or taxonomy changes were made.

## 2. Files Changed

- `apps/user_app/lib/features/deals/deal_details_sheet.dart`
- `apps/user_app/lib/features/home/home_screen.dart`
- `apps/user_app/lib/core/widgets/share_options_sheet.dart`
- `apps/user_app/lib/features/menu/request_store_screen.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_21_FIX_MODAL_BANNER_SUGGEST_STORE_REPORT.md`

## 3. Offer Details Dismiss Fix Summary

The offer details bottom sheets now explicitly set:

- `isDismissible: true`
- `enableDrag: true`

This applies to both already-loaded deal details and public offer detail loading sheets. Existing drag-to-dismiss and close/back behavior were preserved.

## 4. Banner Timing

- Old value: 6 seconds.
- New value: 10 seconds.

Manual swipe support and educational banner content were preserved.

## 5. Menu Share Affario Dismiss Fix Summary

The shared `showShareOptionsSheet` now explicitly sets:

- `isDismissible: true`
- `enableDrag: true`
- `useRootNavigator: true`

This keeps the share UI app-controlled and avoids attaching the sheet to the wrong nested tab route context. No share architecture, deep links, packages, or visual redesign were added.

## 6. Suggest Store Dropdowns Summary

The Suggest Store demo flow now has:

- store name text input,
- city dropdown,
- area dropdown,
- category dropdown,
- optional notes text input,
- existing safe local success behavior.

City/category/area are no longer primary free-text fields.

## 7. City List Used

The pilot-safe city list is:

- طرابلس
- بنغازي
- مصراتة
- الزاوية
- سبها
- زليتن
- الخمس
- البيضاء
- طبرق
- درنة
- أخرى

Default city: طرابلس.

## 8. Category List Source

The category dropdown is sourced from `affarioCategoryVisuals` in `category_display_config.dart`, excluding the `all` entry.

This keeps the approved Affario display labels and avoids adding a second category taxonomy.

## 9. Area List Behavior

When city is طرابلس, the area dropdown uses the Tripoli area list.

When any other city is selected, the area dropdown changes to a smaller generic list:

- غير محدد
- وسط المدينة
- منطقة تجارية
- أخرى

Changing city safely resets the selected area to the first valid option for that city.

## 10. Submission / API Contract Behavior

No backend API contract was changed.

The Suggest Store screen still uses the existing local/demo success behavior. Selected city/category/area are kept in client-side form state for pilot-quality input, but no new backend submission payload or fake category IDs were introduced.

## 11. Excluded Fields

- No owner/employee/customer role field was added.
- No store owner name field was added.
- No store owner phone field was added.
- No social link fields were added in this sprint.

## 12. Scope Compliance

- Backend not modified.
- Database not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- No packages added.
- No dependency upgrades.
- No backend API contracts changed.
- No auth/session/storage logic changed.
- No favorites logic changed.
- No search logic changed.
- No category taxonomy changed.
- No APK build run.
- No destructive commands run.
- Product spelling remains Affario.

## 13. Flutter Analyze Result

Attempted:

```powershell
flutter analyze
```

Result: TIMEOUT after approximately 190 seconds in `apps/user_app`.

No analyzer output was available before timeout. Manual rerun is required.

## 14. Commands Run

```powershell
rg -n "showModalBottomSheet|Timer|Duration\(|Suggest|suggest|store suggestion|suggest-store|suggestStore|اقترح|رشح|شارك Affario" apps/user_app/lib/features apps/user_app/lib/core
dart format apps/user_app/lib/features/home/home_screen.dart apps/user_app/lib/features/deals/deal_details_sheet.dart apps/user_app/lib/core/widgets/share_options_sheet.dart apps/user_app/lib/features/menu/request_store_screen.dart
flutter analyze
rg -n "Duration\(seconds: 10\)|isDismissible: true|enableDrag: true|useRootNavigator: true" apps/user_app/lib/features/home/home_screen.dart apps/user_app/lib/features/deals/deal_details_sheet.dart apps/user_app/lib/core/widgets/share_options_sheet.dart
rg -n "Image\.asset|flutter_svg|assets/icons/categories|<single-f spelling variants>" apps/user_app/lib/features/home/home_screen.dart apps/user_app/lib/features/deals/deal_details_sheet.dart apps/user_app/lib/core/widgets/share_options_sheet.dart apps/user_app/lib/features/menu/request_store_screen.dart
```

`dart format` timed out after approximately 121 seconds.
`flutter analyze` timed out after approximately 190 seconds.

## 15. Manual QA Checklist

- Run `flutter analyze`.
- Open Home and confirm banner changes around every 10 seconds.
- Confirm manual banner swipe still works.
- Open offer details.
- Tap outside/background and confirm it closes.
- Open offer details again.
- Drag down and confirm it closes.
- Open Menu.
- Tap Share Affario.
- Tap outside/background and confirm it closes.
- Open Share Affario again.
- Drag down and confirm it closes.
- Confirm share does not crash.
- Open Suggest Store.
- Confirm city dropdown exists.
- Confirm default city is طرابلس.
- Confirm category dropdown exists and excludes الكل.
- Confirm category dropdown uses approved labels only.
- Confirm area dropdown exists.
- Confirm Tripoli area list appears when طرابلس is selected.
- Change city to another city and confirm area list changes safely.
- Select city/category/area and enter store name.
- Submit and confirm existing safe local success behavior.
- Confirm no raw JSON/null/mojibake.
- Search كافيه.
- Search ملابس.
- Search 10%.
- Confirm Offers filter still has all 18 categories.
- Confirm Stores filter still has all 18 categories.

## 16. Known Limitations

- Suggest Store remains a local/demo flow until the backend submission integration sprint.
- Selected city/category/area are not sent to a backend in this sprint because API contract changes were forbidden.
- Flutter tooling timed out in Codex; manual analyzer verification is still required.

## 17. Final Recommendation

Ready for manual RC QA. If manual `flutter analyze` passes and the modal/dropdown checks pass, Sprint 7.21 can move back toward acceptance.

