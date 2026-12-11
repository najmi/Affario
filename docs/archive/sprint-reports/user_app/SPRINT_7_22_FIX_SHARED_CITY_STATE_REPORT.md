# Sprint 7.22-Fix - Shared Local City State Report

## 1. Overall Status

PASS WITH MANUAL QA REQUIRED.

The Flutter User App now has one shared local selected-city state for the current app session. Home and the Location screen both read/write the same source, so the selected city should no longer reset to طرابلس when navigating away from Home and returning.

No backend filtering, backend API changes, packages, or panel/database changes were added.

## 2. Files Changed

- `apps/user_app/lib/core/state/selected_city_state.dart`
- `apps/user_app/lib/features/home/home_screen.dart`
- `apps/user_app/lib/features/location/location_screen.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_22_FIX_SHARED_CITY_STATE_REPORT.md`

## 3. Root Cause of City Reset

Sprint 7.22 stored the selected city in `HomeScreen` local widget state. When Home was recreated after navigation, that local state initialized back to `AppStrings.defaultCity`, so the header returned to طرابلس.

## 4. Root Cause of Menu/Location Not Updating Home

The Location screen had its own local `_selectedCity` state and did not write to the Home state. Home and Location were separate city sources.

## 5. Shared City State Implementation Summary

Added `SelectedCityState`, a small Flutter-only `ChangeNotifier` singleton under `apps/user_app/lib/core/state/selected_city_state.dart`.

It provides:

- default city: طرابلس,
- shared current city,
- pilot city list,
- `setCity(...)` with listener notification.

Home now listens with `AnimatedBuilder` and updates the city chip from `SelectedCityState.instance.city`.

Location now initializes from `SelectedCityState.instance.city` and calls `SelectedCityState.instance.setCity(city)` when a city chip is selected.

## 6. Persistence Behavior

City is session-only.

No app-restart persistence was added because there was no existing selected-city storage helper, and this sprint explicitly avoids broader storage/auth/session behavior changes.

## 7. Home City Behavior

- Default Home city remains طرابلس.
- Home city picker uses the shared pilot city list.
- Selecting a city from Home updates `SelectedCityState`.
- Home header listens to the shared state and updates immediately.
- Navigating away and returning to Home should keep the selected city during the app session.

## 8. Menu/Location City Behavior

- Location screen uses the same shared pilot city list.
- Selecting a city in Location updates `SelectedCityState`.
- Returning to Home should show the city selected from Location.

## 9. Backend City Filtering

No backend city filtering was added.

The city selection is a UI/session consistency fix only.

## 10. Scope Compliance

- Backend not modified.
- Database not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- No packages added.
- No dependency upgrades.
- No API contract changes.
- No backend city filtering.
- No auth/session/storage logic changes.
- No search smart expansion.
- No category taxonomy changes.
- No Android Gradle/signing/package changes.
- No destructive commands.
- Product spelling remains Affario.

## 11. Flutter Analyze Result

Attempted:

```powershell
flutter analyze
```

Result: TIMEOUT after approximately 181 seconds in `apps/user_app`.

No analyzer output was available before timeout. Manual rerun is required.

## 12. Commands Run

```powershell
rg -n "String _selectedCity|static const _cities|static const _areasByCity|طرابلس|بنغازي|for \(final city" apps/user_app/lib/features/location/location_screen.dart
rg -n "_selectedCity|SelectedCityState|pilotHomeCities|Duration\(seconds: 10\)|height: 208|_categoryScrollController|animateTo\(" apps/user_app/lib/features/home/home_screen.dart apps/user_app/lib/features/location/location_screen.dart apps/user_app/lib/core/state/selected_city_state.dart
rg -n "<single-f spelling variants>|Image\.asset|flutter_svg|assets/icons/categories" apps/user_app/lib/features/home/home_screen.dart apps/user_app/lib/features/location/location_screen.dart apps/user_app/lib/core/state/selected_city_state.dart
rg -n "طرابلس|قرقارش|اختر مدينتك|سيتم" apps/user_app/lib/features/location/location_screen.dart apps/user_app/lib/core/state/selected_city_state.dart apps/user_app/lib/features/home/home_screen.dart
dart format apps/user_app/lib/core/state/selected_city_state.dart apps/user_app/lib/features/home/home_screen.dart apps/user_app/lib/features/location/location_screen.dart
flutter analyze
rg -n "SelectedCityState|_cityState|AnimatedBuilder|pilotCities|Duration\(seconds: 10\)|height: 208|_categoryScrollController|animateTo\(" apps/user_app/lib/core/state/selected_city_state.dart apps/user_app/lib/features/home/home_screen.dart apps/user_app/lib/features/location/location_screen.dart
rg -n "Image\.asset|flutter_svg|assets/icons/categories|<single-f spelling variants>|Ø|Ù|\?\?\?" apps/user_app/lib/core/state/selected_city_state.dart apps/user_app/lib/features/home/home_screen.dart apps/user_app/lib/features/location/location_screen.dart
```

`dart format` timed out after approximately 121 seconds.
`flutter analyze` timed out after approximately 181 seconds.

## 13. Manual QA Checklist

- Run `flutter analyze`.
- Open Home.
- Confirm default city is طرابلس.
- Tap Home city chip.
- Select بنغازي.
- Confirm Home header updates to بنغازي.
- Navigate to another bottom tab.
- Return to Home.
- Confirm Home still shows بنغازي.
- Open Menu/location city selection.
- Select مصراتة.
- Return to Home.
- Confirm Home shows مصراتة.
- Scroll Home.
- Confirm city does not revert to طرابلس.
- Confirm banner has no overflow.
- Confirm banner timing remains 10 seconds.
- Select later category then tap `عرض كل الفئات`.
- Confirm category row scrolls back to `الكل`.
- Confirm Share Affario still closes by outside tap and drag.
- Confirm Search كافيه.
- Confirm Search ملابس.
- Confirm Search 10%.
- Confirm no raw JSON/null/mojibake/broken icons.

## 14. Known Limitations

- Selected city persists only during the current app session.
- Selected city does not filter backend/public API results yet.
- Flutter formatting/analyzer commands timed out in Codex and must be rerun manually.

## 15. Final Recommendation

Ready for manual QA. Accept Sprint 7.22-Fix if Home and Location stay synchronized during navigation and manual analyzer checks pass.
