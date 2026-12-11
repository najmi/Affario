# Sprint 7.7 - User App OTP Login UX + Session Handling Report

## 1. Overall Status

PASS WITH MANUAL VERIFICATION REQUIRED.

The User App placeholder login/OTP flow was replaced with a real development-mode backend OTP flow. Basic session handling, token persistence, session restore, refresh fallback, logout, and menu/profile state were added.

No favorites, reminders, marketing preferences, backend changes, real SMS, or real WhatsApp integration were implemented.

## 2. Files Changed

User App:

- `apps/user_app/lib/core/api/api_client.dart`
- `apps/user_app/lib/core/api/user_auth_api_service.dart`
- `apps/user_app/lib/core/storage/auth_token_store.dart`
- `apps/user_app/lib/core/storage/auth_token_store_base.dart`
- `apps/user_app/lib/core/storage/auth_token_store_stub.dart`
- `apps/user_app/lib/core/storage/auth_token_store_web.dart`
- `apps/user_app/lib/features/auth/auth_session.dart`
- `apps/user_app/lib/features/auth/login_screen.dart`
- `apps/user_app/lib/features/auth/otp_screen.dart`
- `apps/user_app/lib/features/menu/menu_screen.dart`
- `apps/user_app/lib/app/router/app_shell.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_7_USER_APP_OTP_LOGIN_SESSION_HANDLING_REPORT.md`

## 3. Current Auth Flow Implemented

Implemented flow:

1. User opens Menu.
2. User taps login.
3. Login screen requests OTP from `/user-auth/request-otp`.
4. OTP screen receives phone, challenge info, and optional `developmentOtp`.
5. OTP verification sends `{ "phone": "...", "code": "..." }` to `/user-auth/verify-otp`.
6. On success, access/refresh tokens are stored.
7. App calls `/user-auth/me` to load the basic user profile.
8. Menu reflects authenticated state.
9. Logout calls `/user-auth/logout` when possible and clears local session.

Public browsing remains guest-accessible.

## 4. User Auth API Client Summary

Added `UserAuthApiService` methods:

- `requestOtp(phone, reason, preferredChannel)`
- `verifyOtp(phone, code)`
- `refresh(refreshToken)`
- `logout(accessToken)`
- `me(accessToken)`

Important contract detail:

- Verify sends `code`, not `otp`.
- Request defaults to `reason: profile` and `preferredChannel: whatsapp`.
- Authenticated calls attach `Authorization: Bearer <accessToken>`.

`ApiClient` now supports JSON `POST` and optional request headers without changing existing public API behavior.

## 5. Session Storage Approach and Limitation

Storage approach:

- Flutter Web uses browser `localStorage`.
- Non-Web platforms use an in-memory fallback because no secure storage package exists yet.
- Tokens are not printed, logged, or shown in UI.

Limitations:

- Web localStorage is acceptable for local development only.
- Non-Web in-memory fallback does not survive app restart.
- Production mobile should add a secure storage package in a future sprint.

## 6. Login Screen Behavior

The login screen now:

- Shows Arabic RTL phone entry.
- Accepts Libya phone formats like `0912345678`, `0922345678`, and `+218912345678`.
- Calls `/user-auth/request-otp`.
- Shows loading state.
- Shows readable Arabic validation/network/rate-limit errors.
- Navigates to OTP screen on success.
- Displays no token data.
- Keeps “continue without login” available.

## 7. OTP Screen Behavior

The OTP screen now:

- Accepts 6 digits only.
- Shows `developmentOtp` only if the backend returned it.
- Verifies through `/user-auth/verify-otp`.
- Sends `code`, not `otp`.
- Saves session after successful verification.
- Supports resend through `/user-auth/request-otp`.
- Shows readable Arabic errors for invalid/expired code and rate limiting.
- Allows editing the phone by returning to login.

## 8. Menu/Profile Behavior

Guest state:

- Shows login card and benefit copy.
- Keeps public navigation available.
- Keeps Merchant Panel link working.

Authenticated state:

- Shows `حسابي`.
- Shows user phone when available.
- Shows logout action.
- Logout clears local session even if backend logout fails due to expiry/network.

No profile editing was added.

## 9. Refresh / Session Restoration Behavior

`AppShell` triggers quiet restore on startup.

If stored tokens exist:

- App tries `/user-auth/me`.
- If access token is expired and backend returns 401, app attempts `/user-auth/refresh`.
- If refresh succeeds, app stores rotated tokens and retries profile load.
- If refresh fails, local session is cleared and app remains usable as guest.

The app does not ask for OTP on every app open.

## 10. Auth-Required Action Foundation

Added `AuthSession.requireAuth(context)` as a lightweight foundation for future flows:

- save offer
- follow store
- save category
- reminder

This sprint did not wire it into favorites or heart buttons.

## 11. Development OTP Handling

If backend returns `developmentOtp`, the OTP screen shows:

- `رمز التطوير: <code>`

If missing, no development code is shown. This keeps production behavior safe because production should not return the OTP code.

## 12. Public Browsing Preservation

Preserved:

- Home public browsing.
- Home categories including `الكل`.
- Public search/filter.
- Public offer image rendering.
- Offer detail bottom sheet.
- Store detail actions/share/maps.
- Merchant Panel link.
- Arabic RTL.
- No login required for app start, Home, Offers, Stores, Search, or public details.

## 13. What Was Not Implemented

Not implemented:

- Favorites add/remove/list.
- Reminders.
- Marketing preferences.
- Store follow.
- Category favorites.
- Profile edit.
- Real SMS provider.
- Real WhatsApp provider.
- Backend changes.
- Secure mobile token storage package.

## 14. Known Limitations

- Native mobile session persistence is in-memory only until a secure storage package is approved.
- Web localStorage is local-development friendly but not final production security.
- Manual verification is required against a running backend.
- Rate-limit/cooldown behavior depends on backend state and prior OTP requests.

## 15. Commands Run

Read-only/scoped inspection commands only:

- `Get-Content`
- `rg`

No Flutter build, APK build, Flutter run, backend dev server, frontend dev server, tests, package install, or destructive commands were run.

## 16. Manual Verification Steps

Backend should already be running from prior sprint.

1. Start backend.
2. Start User App in Chrome:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
flutter run -d chrome --dart-define=AFFARIO_API_BASE_URL=http://localhost:3000 --dart-define=AFFARIO_MERCHANT_PANEL_URL=http://localhost:3001
```

3. Open Menu.
4. Tap login.
5. Enter `0912345678`.
6. Request OTP.
7. Confirm OTP screen opens.
8. Confirm development OTP is visible only if backend returned it.
9. Enter the 6-digit development code.
10. Confirm login succeeds.
11. Confirm Menu shows authenticated state.
12. Refresh/reopen app if practical.
13. Confirm session restores or refreshes without OTP.
14. Tap logout.
15. Confirm guest state returns.
16. Confirm Home/Offers/Stores/Search still work without login.
17. Confirm no login is required on app start.
18. Confirm invalid phone shows readable Arabic validation.
19. Confirm invalid code shows readable Arabic error.
20. Confirm rate-limited resend shows readable Arabic error.
21. Later APK test: use PC IP backend URL, not localhost.

## 17. Explicit Confirmations

- Backend not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- No real SMS sent.
- No real WhatsApp sent.
- No destructive commands used.
- No package additions.
- Product spelling remains Affario.

## 18. Recommended Next Sprint

Sprint 7.8 - Authenticated Favorites Integration.

Recommended scope:

- Wire save offer/follow store/save category to backend favorites.
- Use `AuthSession.requireAuth(context)` to prompt login at the moment of intent.
- Keep public browsing unauthenticated.
