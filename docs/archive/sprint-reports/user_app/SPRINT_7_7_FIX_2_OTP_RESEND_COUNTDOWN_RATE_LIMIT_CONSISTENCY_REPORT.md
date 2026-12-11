# Sprint 7.7-Fix-2 — OTP Resend Countdown + Rate Limit Message Consistency

## Overall Status

PASS pending manual verification.

This focused patch adds a 60-second resend countdown on the user OTP screen and keeps the auth rate-limit message consistent with the newer approved Arabic wording.

## Files Changed

- `apps/user_app/lib/features/auth/otp_screen.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_7_FIX_2_OTP_RESEND_COUNTDOWN_RATE_LIMIT_CONSISTENCY_REPORT.md`

## Countdown Behavior

- The OTP screen starts a 60-second resend countdown when it opens after a successful OTP request.
- The resend button is disabled while the countdown is active.
- The disabled label shows:
  - `إعادة الإرسال بعد 60 ثانية`
  - then counts down to zero.
- When the countdown reaches zero, the button becomes enabled and shows:
  - `إعادة إرسال الرمز`
- The resend handler also guards against early calls, so `request-otp` is not called before the countdown reaches zero.
- After a successful resend, the countdown restarts from 60 seconds.
- If the backend returns a development OTP, the OTP screen updates the displayed development code.
- Old errors are cleared when a resend starts.
- The countdown timer is cancelled safely in `dispose()`.

## Rate-Limit Message Consistency

The auth error mapper already uses the newer approved message:

`تم إرسال طلبات كثيرة. انتظر قليلاً قبل طلب رمز جديد.`

A scoped search of the auth UI/API files found no old fallback wording:

`تم إرسال طلبات كثيرة. حاول لاحقاً`

## Behavior Preserved

- OTP verify still sends `code`.
- Editing the OTP code still clears the visible error.
- Development OTP is displayed only when returned by the backend.
- Session, menu, logout, and public browsing behavior were not changed.
- Favorites were not implemented or modified.

## Commands Run

- `Get-Content apps/user_app/lib/features/auth/otp_screen.dart`
- `Get-Content apps/user_app/lib/features/auth/auth_session.dart`
- `rg` scoped to `apps/user_app/lib/features/auth` and `apps/user_app/lib/core/api/user_auth_api_service.dart`

No Flutter build, test, dev server, backend, database, merchant panel, or admin panel commands were run.

## Manual Verification Steps

1. Start the backend normally.
2. Start the Flutter user app.
3. Request OTP with a valid Libyan phone number.
4. Confirm the OTP screen immediately shows `إعادة الإرسال بعد 60 ثانية`.
5. Confirm tapping resend before zero does not request a new OTP.
6. Wait until the countdown reaches zero.
7. Confirm the button changes to `إعادة إرسال الرمز`.
8. Tap resend and confirm a new OTP request is made.
9. Confirm the countdown restarts from 60 seconds.
10. Trigger rate limiting and confirm the error text is:
    `تم إرسال طلبات كثيرة. انتظر قليلاً قبل طلب رمز جديد.`

## Scope Compliance

- No backend files modified.
- No database files modified.
- No merchant panel files modified.
- No admin panel files modified.
- No unrelated user app files modified.
- No packages added.
- No OTP backend behavior changed.
- Affario spelling preserved.

## Final Recommendation

Accept Sprint 7.7-Fix-2 after manual verification confirms the resend countdown and rate-limit message behavior in the app.
