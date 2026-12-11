# Sprint 7.13 - Search Regression Fix + Android Device QA Preparation

## Overall Status

PASS WITH MANUAL QA REQUIRED.

The focused Tripoli/default city-search regression was patched in the User App search helper. No backend, Merchant Panel, Admin Panel, database, package, or UI redesign changes were made.

## Files Changed

- `apps/user_app/lib/core/utils/city_search_query.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_13_SEARCH_REGRESSION_FIX_ANDROID_DEVICE_QA_PREPARATION_REPORT.md`

## Root Cause

Sprint 7.12-Fix added client-side city-aware filtering, but every detected city was treated the same way. That made Tripoli behave like a non-default city: returned offers/stores had to explicitly include `طرابلس` or a Tripoli area hint in their mapped fields.

Some valid MVP Tripoli/default offers do not expose a literal city string in the public response, so queries like `قهوة 50% طرابلس` could be filtered out even when `قهوة 50%` returned valid results.

## Search Parsing Fix

`CitySearchMatch` now supports default-city behavior through `isDefaultCity`.

After the fix:

- City extraction still removes city tokens and preserves the remaining search text.
- `طرابلس` is treated as the current default city.
- Tripoli/default searches keep neutral results unless the result explicitly mentions another known city.
- Benghazi and other non-default cities still require explicit city or area evidence.
- Search screens continue to call backend public search with the remaining query text only.
- No backend cityId filtering was added.

## City Filtering Rules After Fix

Default/Tripoli behavior:

- `طرابلس` allows results with explicit Tripoli evidence.
- `طرابلس` also allows neutral/default results with no explicit city evidence.
- `طرابلس` excludes results that explicitly mention another known city or area.

Benghazi/non-default behavior:

- `بنغازي` and other non-default cities require explicit city or area evidence in returned offer/store fields.
- If no explicit non-default city match exists, the correct result is an empty state.
- Tripoli/default results are not shown for Benghazi-only searches.

## Search Cases Covered

Manual cases to verify:

- `50%`
- `50`
- `قهوة`
- `قهوة 50%`
- `50% قهوة`
- `قهوة 50% طرابلس`
- `50% قهوة طرابلس`
- `طرابلس قهوة 50%`
- `50% قهوة بنغازي`

Expected behavior:

- Tripoli/default variants should return the same valid default result as the city-less query unless the result explicitly belongs to another city.
- Benghazi should not show Tripoli/default results.

## 7.12 Dependency/Security Verification Summary

- `flutter_secure_storage` remains present in `pubspec.yaml`.
- `flutter_secure_storage` is present in `pubspec.lock`.
- No new dependency was added in this sprint.
- Conditional token storage import remains:
  - native/IO: `auth_token_store_secure.dart`
  - web: `auth_token_store_web.dart`
- Secure native token storage from Sprint 7.12 is preserved.
- Web storage behavior is unchanged.
- Logout still clears stored auth session through `AuthTokenStore.clear()`.
- Refresh persistence still writes rotated access/refresh tokens through `AuthTokenStore.write()`.
- Known acceptable analyze info remains: `dart:html` deprecation in web token storage.

## Chrome Smoke Test Checklist

1. Start backend:
   ```powershell
   cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\backend"
   npm.cmd run start:dev
   ```
2. Start User App Chrome:
   ```powershell
   cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
   flutter pub get
   flutter run -d chrome --dart-define=AFFARIO_API_BASE_URL=http://localhost:3000
   ```
3. Home:
   - multiple offers appear if multiple public offers exist.
   - tap `الكل`.
   - refresh while `الكل`.
   - select `مطاعم ومقاهي`.
   - refresh.
   - selected category remains selected.
4. Offers:
   - search `50%`.
   - search `50`.
   - search `قهوة`.
   - search `قهوة 50%`.
   - search `50% قهوة`.
   - search `قهوة 50% طرابلس`.
   - search `50% قهوة طرابلس`.
   - search `50% قهوة بنغازي`.
5. Search screen:
   - repeat `قهوة 50% طرابلس`.
   - repeat `50% قهوة بنغازي`.
6. Location:
   - choose `طرابلس`.
   - Tripoli areas appear.
   - choose `بنغازي`.
   - Tripoli areas do not appear.
7. Auth/Favorites:
   - login.
   - save offer.
   - remove offer.
   - logout.
8. Confirm:
   - no raw JSON.
   - no stack traces.
   - no token display.
   - no mojibake.
   - no broken bottom navigation labels.

## Android APK/Device QA Preparation

Do not use `localhost` for a phone. Use the PC IP address on the same Wi-Fi network.

Examples:

- Backend: `http://192.168.1.50:3000`
- Merchant Panel: `http://192.168.1.50:3001`

Phone browser checks before APK:

```text
http://<PC_IP>:3000/public/home
http://<PC_IP>:3000/public/offers
http://<PC_IP>:3001
```

APK debug build command for later:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
flutter clean
flutter pub get
flutter build apk --debug --dart-define=AFFARIO_API_BASE_URL=http://<PC_IP>:3000 --dart-define=AFFARIO_MERCHANT_PANEL_URL=http://<PC_IP>:3001
```

APK output path:

```text
apps\user_app\build\app\outputs\flutter-apk\app-debug.apk
```

Android device QA checklist:

1. Install APK.
2. Confirm app is not an old cached version.
3. Open Home as guest.
4. Test Home offers and `الكل`.
5. Test Home category refresh.
6. Test Offers search:
   - `50%`
   - `قهوة 50% طرابلس`
   - `50% قهوة بنغازي`
7. Test Search screen.
8. Test Location city list.
9. Login with OTP.
10. Save/remove favorite.
11. Fully close app.
12. Reopen app.
13. Confirm session persists if secure storage works.
14. Logout.
15. Confirm session/favorites clear.
16. Turn Wi-Fi off/on.
17. Confirm readable error/retry.
18. Scroll Home/Offers/Stores for several minutes.
19. Open/close offer bottom sheets repeatedly.
20. Watch for:
   - lag
   - device heat
   - repeated image reloads
   - stuck loading
   - raw errors
   - mojibake
   - broken external links

## Known Limitations

- City-aware search is still client-side until backend cityId filtering exists.
- Location city/area data is still local/temporary until backend city/area API exists.
- Android secure storage requires real device/APK validation.
- Web storage still uses deprecated `dart:html`.
- `flutter analyze` timed out in Codex, so final analyze status must be confirmed locally.

## What Was Not Changed

- Backend was not modified.
- Merchant Panel was not modified.
- Admin Panel was not modified.
- Database/migrations were not modified.
- No packages were added.
- Secure native token storage was preserved.
- Web storage behavior was unchanged.
- Refresh throttle was preserved.
- Favorites parallel loading was preserved.
- Search debounce was preserved.
- Public browsing remains unauthenticated.
- OTP/login/logout/session behavior was not changed.
- No APK build was run.
- No destructive commands were used.

## Commands Run

- `Get-Content` on the sprint request attachment.
- `Get-Content` / `Select-String` / `rg` inspections for search, API, and storage files.
- `dart format --output=none lib\core\utils\city_search_query.dart`
  - Result: timed out after 30 seconds.
- `flutter analyze`
  - Result: timed out after 60 seconds.
- `rg -n "طرابلس|بنغازي|قهوة" apps/user_app/lib/core/utils/city_search_query.dart`
  - Result: confirmed city strings are real UTF-8.
- `rg -n "flutter_secure_storage" apps/user_app/pubspec.lock apps/user_app/pubspec.yaml`
  - Result: dependency present in both files.

## Manual Verification Steps

Run locally:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
flutter pub get
flutter analyze
flutter run -d chrome --dart-define=AFFARIO_API_BASE_URL=http://localhost:3000
```

Then complete the Chrome smoke checklist above.

## Recommended Next Sprint

If manual Chrome verification passes:

`Sprint 7.14 - Android APK Build + Device QA Execution`

If city search still regresses:

`Sprint 7.13-Fix - City Search Filtering Correction`
