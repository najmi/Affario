# Sprint 7.14 - Android APK Build + Device QA Execution

## Overall Status

PASS WITH MANUAL DEVICE QA REQUIRED.

This sprint prepared the Affario User App for Android debug APK QA. No feature work was implemented. One tiny Android debug-only configuration was added so the debug APK can call the local backend over `http://<PC_IP>:3000` during device QA.

## Files Changed

- `apps/user_app/android/app/src/debug/AndroidManifest.xml`
- `docs/archive/sprint-reports/user_app/SPRINT_7_14_ANDROID_APK_BUILD_DEVICE_QA_EXECUTION_REPORT.md`

## Pre-Build Inspection Summary

- `flutter_secure_storage` is present in `pubspec.yaml`.
- `flutter_secure_storage` is present in `pubspec.lock`.
- User App supports dart defines:
  - `AFFARIO_API_BASE_URL`
  - `AFFARIO_MERCHANT_PANEL_URL`
- Default local values remain:
  - API: `http://localhost:3000`
  - Merchant Panel: `http://localhost:3001`
- For real Android device QA, these must be replaced with the PC LAN IP.

## Android Manifest / Permissions Summary

Main manifest:

- `android.permission.INTERNET` exists.
- No GPS/location permission found.
- No camera permission found.
- No read/write storage permission found.
- No audio permission found.

Debug manifest:

- `android.permission.INTERNET` exists.
- Added debug-only `android:usesCleartextTraffic="true"` so a debug APK can call local HTTP backend URLs like `http://<PC_IP>:3000`.

Release/main manifest was not changed. The cleartext allowance is scoped to debug builds for local QA.

## Dependency / Secure Storage Summary

- No packages were added in Sprint 7.14.
- Secure native storage from Sprint 7.12 is preserved.
- Conditional storage import remains:
  - native/IO uses `auth_token_store_secure.dart`
  - web uses `auth_token_store_web.dart`
- Web storage behavior remains unchanged.
- Android secure storage persistence still requires real-device validation.

## Exact Local Commands

Find PC IP:

```powershell
ipconfig
```

Use the IPv4 address on the same Wi-Fi as the phone, for example:

```text
192.168.1.50
```

Start backend:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\backend"
npm.cmd run start:dev
```

Start Merchant Panel if needed for merchant-link testing:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\merchant_panel"
$env:NEXT_PUBLIC_AFFARIO_API_BASE_URL="http://<PC_IP>:3000"
npm.cmd run dev -- -p 3001
```

## Phone Browser Pre-Checks

Before installing the APK, open these from the phone browser:

```text
http://<PC_IP>:3000/public/home
http://<PC_IP>:3000/public/offers
http://<PC_IP>:3001
```

If these do not open on the phone, fix Wi-Fi/firewall/backend binding before testing the APK.

## APK Build Command

Do not use `localhost` for Android phone testing.

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
flutter clean
flutter pub get
flutter analyze
flutter build apk --debug --dart-define=AFFARIO_API_BASE_URL=http://<PC_IP>:3000 --dart-define=AFFARIO_MERCHANT_PANEL_URL=http://<PC_IP>:3001
```

APK output path:

```text
apps\user_app\build\app\outputs\flutter-apk\app-debug.apk
```

## Android Installation Guidance

1. Remove any old Affario APK from the phone.
2. Install the new debug APK.
3. If Android warns about unknown app source, allow it only for this install.
4. Confirm this is not the old cached app:
   - Tripoli/Benghazi search logic behaves as Sprint 7.13 expects.
   - Location screen shows the city list.
   - Home does not show only one offer when multiple public offers exist.

## Android Device QA Checklist

### 1. Connectivity

- Phone and PC are on the same Wi-Fi.
- Phone browser can open:
  - `http://<PC_IP>:3000/public/home`
  - `http://<PC_IP>:3000/public/offers`
- App opens without invalid response.
- App does not use `localhost`.

### 2. Guest Browsing

- Home opens as guest.
- Offers opens as guest.
- Stores opens as guest.
- Search opens as guest.
- No login required for browsing.

### 3. Home

- Multiple offers show if backend has multiple public offers.
- Tap `الكل`.
- Refresh while `الكل`.
- Select `مطاعم ومقاهي`.
- Refresh.
- Selected category remains selected.
- No overflow.
- No mojibake.

### 4. Search / Offers

Test:

- `50%`
- `50`
- `قهوة`
- `قهوة 50%`
- `50% قهوة`
- `قهوة 50% طرابلس`
- `50% قهوة طرابلس`
- `طرابلس قهوة 50%`
- `50% قهوة بنغازي`

Expected:

- Tripoli/default searches return correct default results when available.
- Benghazi search does not show Tripoli/default result.
- Empty state is readable if no Benghazi result exists.

### 5. Search Screen

- Repeat `قهوة 50% طرابلس`.
- Repeat `50% قهوة بنغازي`.
- Clear search works.
- No raw JSON.
- No broken Arabic.

### 6. Location

- City list visible.
- `طرابلس` shows Tripoli areas.
- `بنغازي` does not show Tripoli areas.
- Cities with no areas show: `سيتم إضافة مناطق هذه المدينة قريباً`
- No GPS permission requested.

### 7. Auth / OTP

- Request OTP.
- Verify OTP.
- User becomes logged in.
- Development OTP appears only if backend returns it.
- Logout works.
- Logout clears authenticated state.

### 8. Secure Storage Validation

- Login on Android.
- Fully close the app.
- Reopen the app.
- Confirm session persists.
- Logout.
- Fully close and reopen.
- Confirm user remains logged out.

### 9. Favorites

- Save offer.
- Remove offer.
- Follow store if available.
- Unfollow store.
- Favorites tab updates immediately.
- Pull-to-refresh works.
- Logout clears favorites state.

### 10. Store Details

- Open store.
- Share action works or shows readable fallback.
- Phone/WhatsApp/maps actions work or show readable fallback.
- No crash if data is missing.

### 11. Offer Bottom Sheet

- Open/close repeatedly.
- Favorite action works.
- No overflow.
- No stuck loading.

### 12. Network Off/On

- Turn Wi-Fi off.
- Refresh Home/Offers/Stores.
- Readable error/retry appears.
- Turn Wi-Fi on.
- Retry works.

### 13. Performance Observation

- Scroll Home for 2-3 minutes.
- Scroll Offers for 2-3 minutes.
- Scroll Stores for 2-3 minutes.
- Switch tabs repeatedly.
- Open/close offer bottom sheets repeatedly.
- Observe:
  - lag
  - device heat
  - repeated image reloads
  - stuck loading
  - high data use symptoms

### 14. Visual QA

- Arabic RTL correct.
- Bottom navigation labels correct.
- No mojibake.
- Text not clipped.
- Buttons tappable.
- Cards not overflowing.
- Font readable.

## Issue Logging Template

```text
Issue ID:
Screen:
Device:
Android version:
Steps:
Expected:
Actual:
Severity: P0/P1/P2/P3
Screenshot/video:
Likely area:
Recommended sprint:
```

Severity guide:

- P0: app cannot open, login impossible, public browsing broken, data/security leak.
- P1: major feature broken, severe search/favorites/session issue, repeated crash.
- P2: UX issue, minor broken action, performance concern.
- P3: polish/copy/spacing.

## Future UX Note

Do not implement yet.

When search returns no results, a future UX sprint should suggest related offers or stores instead of only showing an empty state.

Examples:

- No coffee result -> suggest cafes/restaurants.
- No 50% result -> suggest nearby discounts like 30% or 40%.
- No Benghazi result -> suggest latest Benghazi offers when city data exists.
- No exact result -> suggest popular stores or latest offers.

## Commands Run

- `Get-Content` on the sprint request attachment.
- `Get-Content apps\user_app\pubspec.yaml`
- `Get-Content apps\user_app\android\app\src\main\AndroidManifest.xml`
- `Get-Content apps\user_app\android\app\src\debug\AndroidManifest.xml`
- `Get-Content apps\user_app\android\app\src\profile\AndroidManifest.xml`
- `Get-Content apps\user_app\lib\core\api\api_config.dart`
- `Get-Content apps\user_app\android\app\build.gradle.kts`
- `rg` inspections for permissions, cleartext config, dart defines, and secure storage.

Not run:

- No APK build.
- No backend server.
- No package install.
- No Flutter analyze in this sprint.
- No destructive commands.

## Known Limitations

- Android secure storage persistence still needs physical-device validation.
- Debug APK local HTTP requires phone and PC to be on the same network.
- PC firewall or backend binding can block phone access even if the app is configured correctly.
- Search no-result recommendations are documented for later but not implemented.
- Production/release network security policy still needs a future release-hardening review.

## Scope Compliance

- Backend not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- Database/migrations not modified.
- No packages added.
- No features implemented.
- Search suggestions not implemented.
- Secure storage preserved.
- Refresh throttle preserved.
- Favorites parallel loading preserved.
- No destructive commands used.
- Product spelling remains Affario.

## Recommended Next Sprint

If APK/device QA passes:

`Sprint 7.15 - Pilot Readiness Bug Fixes + Release Checklist`

If Android storage/session fails:

`Sprint 7.14-Fix - Android Secure Storage Session Persistence Fix`

If search regresses on device:

`Sprint 7.14-Fix - Android Search Regression Fix`
