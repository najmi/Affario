# Sprint 7.5 - User OTP Channel Strategy + Abuse/Cost Guardrails Report

## 1. Overall Status

PASS.

This sprint was completed as an audit, strategy, and documentation sprint only. No OTP implementation, provider integration, favorites integration, source behavior change, schema migration, package change, test run, or dev server run was performed.

## 2. Files Created / Updated

Created:

- `docs/USER_OTP_CHANNEL_STRATEGY_AND_GUARDRAILS.md`
- `docs/archive/sprint-reports/docs/SPRINT_7_5_USER_OTP_CHANNEL_STRATEGY_ABUSE_COST_GUARDRAILS_REPORT.md`

No source behavior was changed.

## 3. Backend OTP/Favorites Audit Summary

Inspected backend files:

- `backend/src/user-auth/user-auth.controller.ts`
- `backend/src/user-auth/user-auth.service.ts`
- `backend/src/user-auth/dto/user-auth.dto.ts`
- `backend/src/users/users.controller.ts`
- `backend/src/users/users.service.ts`
- `backend/src/auth/auth.service.ts`
- `backend/src/abuse-protection/abuse-protection.service.ts`
- `backend/src/config/configuration.ts`
- `backend/prisma/schema.prisma`

Current user OTP endpoints:

- `POST /user-auth/request-otp`
- `POST /user-auth/verify-otp`
- `POST /user-auth/refresh`
- `POST /user-auth/logout`
- `GET /user-auth/me`

Current backend OTP state:

- OTP is local/dev and provider-free.
- No SMS provider is integrated.
- No WhatsApp provider is integrated.
- Development mode returns `developmentOtp`.
- Production mode does not return OTP from the current service.
- OTP codes are HMAC-hashed at rest.
- OTP TTL is 5 minutes.
- Failed verification increments challenge attempts.
- `maxAttempts` is 5.
- New OTP request consumes prior unconsumed challenges for the phone.
- Phone validation is Libya-focused.

Current abuse protection:

- Per-phone OTP request in-memory limit: 5/hour.
- Per-IP OTP request in-memory limit: 20/hour.
- Verification attempt limit exists per challenge.
- Missing or incomplete for production: resend cooldown, daily per-phone cap, global spend cap, channel-specific limits, distributed store, admin alert thresholds, and provider delivery status tracking.

Current session behavior:

- Access token TTL is 15 minutes.
- Refresh token/session TTL is 30 days.
- Refresh token hashes are stored in `user_sessions`.
- Refresh rotates sessions and revokes the previous session.
- Logout revokes the active session.

Current authenticated user/favorites endpoints:

- `GET/PATCH /users/me`
- offer favorites under `/users/me/favorites/offers`
- store favorites under `/users/me/favorites/stores`
- category favorites under `/users/me/favorites/categories`
- suggested stores under `/users/me/suggest-stores`

Favorites require an authenticated `user` principal. Offer and store favorites rely on public detail lookups, so unavailable/non-publishable records are filtered or rejected by the public API behavior.

## 4. User App Auth/Favorites Audit Summary

Inspected User App files:

- `apps/user_app/lib/features/auth/login_screen.dart`
- `apps/user_app/lib/features/auth/otp_screen.dart`
- `apps/user_app/lib/features/favorites/favorites_screen.dart`
- `apps/user_app/lib/features/menu/menu_screen.dart`
- `apps/user_app/lib/app/router/app_routes.dart`
- `apps/user_app/lib/app/router/app_shell.dart`

Current User App state:

- Login screen exists but is demo/placeholder.
- OTP screen exists but is demo/placeholder.
- Favorites tab exists but is visual-only.
- No User App calls to `/user-auth/request-otp` or `/user-auth/verify-otp`.
- No access token or refresh token storage.
- No secure storage package/strategy implemented.
- Menu uses mock login state only.
- Save/favorite/reminder flows remain future work.

Recommended later login prompt moments:

- First save offer.
- First follow/save store.
- First save category.
- First reminder.
- Future personalized alerts or marketing preferences.

## 5. Recommended OTP Channel Strategy

Recommended strategy:

- WhatsApp-first if provider pricing, approval, template readiness, and Libya delivery reliability are acceptable.
- SMS fallback only after WhatsApp failure or explicit user request.
- No login required for public browsing.
- Login only at meaningful intent points: save, follow, reminder, profile, personalization.
- Long-lived refresh sessions to reduce repeated OTP prompts and message cost.
- Provider abstraction before production integration.

Important caveats:

- Do not assume WhatsApp is always cheaper.
- Do not assume SMS is always reliable.
- Real provider pricing, approval, delivery rates, and compliance requirements must be checked before production.

## 6. Abuse/Cost Guardrails Summary

Recommended guardrails:

- Libya-only phone validation for MVP.
- Normalize local numbers to `+218...`.
- 60-second resend cooldown.
- Per-phone hourly cap, recommended 3/hour.
- Per-phone daily cap, recommended 5-8/day.
- Per-IP hourly cap, recommended 10/hour.
- Per-device/session cap later when anonymous session/device id exists.
- 5 wrong OTP verification attempts, then temporary lock.
- 15-30 minute lockout after repeated abuse.
- Global daily OTP spend/message cap.
- Admin alert thresholds for send spikes.
- Channel-specific limits for WhatsApp and SMS.
- Audit phone hash, channel, reason, status, IP, user agent, requestId, timestamp.
- Never log full OTP codes in production.
- Avoid exposing whether a phone number is already registered.

## 7. Data/API Recommendations

Current backend already has:

- `user_otp_challenges`
- `user_sessions`
- `favorite_deals`
- `followed_stores`
- `favorite_categories`

Recommended future additions/extensions:

- OTP channel.
- OTP reason.
- phone hash.
- provider message id/status/error code.
- durable abuse counters.
- global daily channel counters.
- marketing consent/preference fields.
- notification preferences.

Recommended future `request-otp` body:

```json
{
  "phone": "0912345678",
  "reason": "favorite_offer",
  "preferredChannel": "whatsapp"
}
```

Recommended OTP reasons:

- `favorite_offer`
- `favorite_store`
- `favorite_category`
- `reminder`
- `profile`
- `session_refresh`
- `marketing_preferences`

## 8. Open Decisions

- Final WhatsApp provider.
- Final SMS provider/fallback provider.
- Real pricing and provider approval timeline.
- Whether SMS fallback is automatic or user-triggered.
- Exact Arabic WhatsApp/SMS templates.
- Secure storage package for Flutter mobile.
- Anonymous device/session identifier strategy for pre-login rate limits.
- Daily OTP spend cap.
- Admin alert channel and operational process.
- Privacy/legal review for OTP, marketing opt-in, audit logging, and retention.

## 9. Recommended Next Sprint

Recommended next sprint:

Sprint 7.6 - Backend OTP Guardrails + Provider Abstraction Foundation.

Why:

- The backend already has local OTP and favorites.
- Provider abstraction and stronger abuse/cost controls should be clarified in code before Flutter favorites creates real OTP traffic.
- This prevents locking Affario into one vendor and reduces SMS/WhatsApp spend risk.

Then:

1. Sprint 7.7 - User App OTP Login UX + Session Handling.
2. Sprint 7.8 - Authenticated Favorites Integration.
3. Sprint 7.9 - Favorites QA + Abuse/Cost Smoke Tests.

## 10. Commands Run

Read-only inspection commands only:

- `Get-Content`
- `Get-ChildItem`
- `rg`

No builds, tests, package installs, Prisma commands, dev servers, provider calls, SMS sends, WhatsApp sends, or destructive commands were run.

## 11. Source Behavior Confirmation

No backend source behavior was changed.

No User App source behavior was changed.

No Merchant Panel files were modified.

No Admin Panel files were modified.

No database schema or migrations were modified.

No package files were modified.

No OTP provider integration was implemented.

No favorites implementation was started.

Product spelling remains Affario.

## 12. Destructive Command Confirmation

No destructive command was used.
