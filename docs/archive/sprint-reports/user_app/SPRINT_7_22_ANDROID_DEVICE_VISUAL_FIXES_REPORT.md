# Sprint 7.22 - Android Device QA Visual Fixes Report

## 1. Overall Status

PASS WITH MANUAL ANDROID QA REQUIRED.

The requested Android/device QA fixes were applied inside the Flutter User App only:

- Home city chip now updates from a local pilot city picker instead of always displaying the default city.
- Home educational banner was adjusted to prevent the reported bottom overflow.
- Home category row now scrolls back to the first item when clearing category selection.

No backend, database, panel, dependency, API contract, search, favorites, or category taxonomy changes were made.

## 2. Files Changed

- `apps/user_app/lib/features/home/home_screen.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_22_ANDROID_DEVICE_VISUAL_FIXES_REPORT.md`

## 3. Home City Root Cause

The Home header rendered `AppStrings.defaultCity` directly inside `_HomeHeader`, so the chip always displayed طرابلس. The separate Location screen had its own local state and did not return a selected city to Home.

## 4. Home City Fix Summary

Home now owns a local `_selectedCity` state initialized to `AppStrings.defaultCity`. Tapping the Home city chip opens a small local city picker and updates the Home header immediately after selection.

## 5. Selected City Persistence

Selected city is local-session based in this sprint.

No persistent city storage was added because the sprint allowed only safe local selected-city handling, and no existing selected-city storage existed. This avoids changing auth/session/storage behavior or backend contracts.

## 6. Banner Overflow Root Cause

The banner content stack had tight vertical constraints on smaller Android screens. The combination of badge, title, subtitle, spacing, and button could exceed the fixed banner height and trigger a debug bottom overflow stripe.

## 7. Banner Overflow Fix Summary

The banner PageView height was increased from `186` to `208`, and internal vertical spacing/padding was tightened slightly:

- container padding reduced from 16 to 14,
- decorative panel top/bottom inset reduced,
- text/button vertical gaps reduced,
- button minimum height reduced from 36 to 34.

The visual style, content, and layout direction were preserved.

## 8. Banner Timing

Banner auto-slide timing remains 10 seconds.

## 9. Category Scroll Reset Root Cause

The category row used a horizontal `ListView` without a `ScrollController`, so clearing the selected category changed state/data but did not move the scrolled category list back to the first item.

## 10. Category Scroll Reset Fix Summary

Home now owns `_categoryScrollController`, passes it to the horizontal category list, disposes it safely, and calls `animateTo(0)` with a 300ms animation after selecting all categories.

Expected result:

- selecting a later category works,
- tapping `عرض كل الفئات` resets data,
- `الكل` is selected,
- the category row scrolls back so `الكل` is visible.

## 11. Overflow Audit Summary

Focused code-level audit was done around the reported Home banner and nearby Home sections. The banner was the only directly patched overflow source. Existing offer details, store details, filter rows, Suggest Store, and share sheet behavior were not changed in this sprint.

Manual Android/device QA is still required to confirm no additional device-specific yellow/black overflow indicators remain.

## 12. Flutter Analyze Result

Attempted:

```powershell
flutter analyze
```

Result: TIMEOUT after approximately 181 seconds in `apps/user_app`.

No analyzer output was available before timeout. Manual rerun is required.

## 13. Commands Run

```powershell
rg -n "defaultCity|طرابلس|selectedCity|city|HomeCategory|ScrollController|عرض كل|كل الفئات|PageController|Duration\(seconds: 10\)" apps/user_app/lib/features/home apps/user_app/lib/features/location apps/user_app/lib/core apps/user_app/lib/app
dart format apps/user_app/lib/features/home/home_screen.dart
flutter analyze
rg -n "_selectedCity|_pickHomeCity|_HomeCityPickerSheet|_categoryScrollController|animateTo\(|Duration\(seconds: 10\)|height: 208|AppStrings.defaultCity" apps/user_app/lib/features/home/home_screen.dart
rg -n "Image\.asset|flutter_svg|assets/icons/categories|<single-f spelling variants>" apps/user_app/lib/features/home/home_screen.dart
```

`dart format` timed out after approximately 121 seconds.
`flutter analyze` timed out after approximately 181 seconds.

## 14. Manual QA Checklist

- Run `flutter analyze`.
- Run the app on Chrome device-size preview or Android.
- Open Home.
- Confirm default city is طرابلس.
- Tap the Home city chip.
- Select another city.
- Confirm Home header updates to selected city.
- Confirm Home does not immediately revert to طرابلس.
- Confirm Home banner has no yellow/black overflow stripe.
- Confirm banner remains readable.
- Confirm banner timing remains around 10 seconds.
- Select a later category from the horizontal category list.
- Tap `عرض كل الفئات`.
- Confirm results show all.
- Confirm `الكل` is selected.
- Confirm category list scrolls back to show `الكل`.
- Open offer details and confirm no overflow.
- Open store details and confirm no overflow.
- Open Offers filters and confirm no overflow.
- Open Stores filters and confirm no overflow.
- Open Suggest Store and confirm no overflow.
- Confirm Share Affario still closes by outside tap and drag.
- Confirm Store share still closes by outside tap and drag.
- Confirm Search كافيه.
- Confirm Search ملابس.
- Confirm Search 10%.
- Confirm no raw JSON/null/mojibake/broken icons.

## 15. Known Limitations

- Home city selection is local-session only. It is not persisted across app restart in this sprint.
- Home city selection does not apply backend city filtering yet.
- Flutter formatting/analyzer commands timed out in Codex and must be rerun manually.

## 16. Scope Compliance

- Backend not modified.
- Database not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- No packages added.
- No dependency upgrades.
- No API contract changes.
- No search smart expansion.
- No category taxonomy changes.
- No destructive commands.
- Product spelling remains Affario.

## 17. Final Recommendation

Ready for manual Android/device QA. Accept Sprint 7.22 if the city chip, banner overflow, category scroll reset, and analyzer checks pass manually.

