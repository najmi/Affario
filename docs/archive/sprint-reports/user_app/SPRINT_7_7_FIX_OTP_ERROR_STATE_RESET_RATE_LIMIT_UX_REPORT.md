# Sprint 7.7-Fix - OTP Error State Reset + Rate Limit UX Report

## 1. Overall Status

PASS WITH MANUAL VERIFICATION REQUIRED.

This focused fix clears stale OTP/login errors when the user edits input and improves the rate-limit/cooldown wording. No backend, panel, storage, public browsing, or favorites behavior was changed.

## 2. Files Changed

- `apps/user_app/lib/features/auth/login_screen.dart`
- `apps/user_app/lib/features/auth/otp_screen.dart`
- `apps/user_app/lib/features/auth/auth_session.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_7_FIX_OTP_ERROR_STATE_RESET_RATE_LIMIT_UX_REPORT.md`

## 3. Root Cause

The login and OTP screens stored backend/validation errors in local `_error` state. That state was cleared on a new request, but it was not cleared when the user edited the phone number or OTP code. A previous rate-limit/cooldown error could therefore remain visible while the user was entering a new phone number that the backend would accept.

## 4. Login Screen Error Reset Fix

Added a phone controller listener in `login_screen.dart`.

Behavior:

- When the phone input changes, any existing error message is cleared immediately.
- The listener does not clear errors during an active OTP request.
- The OTP request still uses the current phone value at submit time.
- No previous challenge/development OTP state is kept on the login screen.

## 5. OTP Screen Error Reset Fix

Added a code controller listener in `otp_screen.dart`.

Behavior:

- When the user edits the 6-digit code, previous invalid-code/rate-limit errors clear immediately.
- Resend errors remain visible until the user edits code or retries later.
- The phone number is not cleared unexpectedly.
- Development OTP remains visible unless a new request replaces it.

## 6. Rate-Limit Message Wording

Updated the 429/rate-limit message to:

`تم إرسال طلبات كثيرة. انتظر قليلاً قبل طلب رمز جديد.`

This general message is used for OTP cooldown/rate-limit cases without guessing whether the backend limit was phone cooldown, phone hourly cap, IP cap, or global cap.

## 7. Preserved Behavior

Preserved:

- Login screen requests OTP from `/user-auth/request-otp`.
- OTP screen verifies via `/user-auth/verify-otp`.
- Verify sends `code`, not `otp`.
- Development OTP is shown only when backend returns it.
- Session save after verify still works.
- Menu authenticated state still works.
- Logout still works.
- Public browsing still works without login.
- No favorites were implemented.

## 8. Commands Run

Read-only inspection commands only:

- `Get-Content`
- `Select-String`

No Flutter build, APK build, backend server, tests, package install, or destructive commands were run.

## 9. Manual Verification Steps

1. Start backend.
2. Start User App in Chrome.
3. Open Menu -> Login.
4. Enter a phone number that is rate-limited or trigger rate-limit by requesting twice quickly.
5. Confirm rate-limit message appears:
   - `تم إرسال طلبات كثيرة. انتظر قليلاً قبل طلب رمز جديد.`
6. Change the phone number.
7. Confirm the old error disappears immediately.
8. Request OTP with the new phone.
9. Confirm success if backend allows it.
10. Go to OTP screen.
11. Enter an invalid code.
12. Confirm error appears.
13. Edit the code.
14. Confirm old error disappears.
15. Verify with correct development OTP.
16. Confirm login succeeds.
17. Confirm Menu shows authenticated state.
18. Logout.
19. Confirm guest state returns.
20. Confirm public browsing still works without login.

## 10. Explicit Confirmations

- Backend not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- No favorites implemented.
- No destructive commands used.
- Product spelling remains Affario.

## 11. Recommended Next Sprint

Sprint 7.8 - Authenticated Favorites Integration.
