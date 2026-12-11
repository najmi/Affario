# Sprint 7.6 - Backend OTP Guardrails + Provider Abstraction Foundation Report

## 1. Overall Status

PASS WITH MANUAL VERIFICATION REQUIRED.

Backend OTP guardrails and the provider abstraction foundation were implemented. No real WhatsApp/SMS provider was integrated, no real messages were sent, and no Flutter/User App integration was started.

## 2. Files Changed

Backend:

- `backend/src/user-auth/dto/user-auth.dto.ts`
- `backend/src/user-auth/otp-provider.service.ts`
- `backend/src/user-auth/user-auth.controller.ts`
- `backend/src/user-auth/user-auth.module.ts`
- `backend/src/user-auth/user-auth.service.ts`
- `backend/src/abuse-protection/abuse-protection.service.ts`
- `backend/src/auth/auth.service.ts`
- `backend/src/config/configuration.ts`
- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20260702000000_otp_channel_guardrails/migration.sql`

Documentation:

- `docs/archive/sprint-reports/docs/SPRINT_7_6_BACKEND_OTP_GUARDRAILS_PROVIDER_ABSTRACTION_REPORT.md`

## 3. Schema / Migration Status

Schema changed: YES.

Fields added to `user_otp_challenges`:

- `channel` with default `whatsapp`
- `reason`
- `provider_status`
- `provider_message_id`
- `provider_error_code`

Migration file created:

- `backend/prisma/migrations/20260702000000_otp_channel_guardrails/migration.sql`

Prisma commands were not run. The founder/developer should run Prisma generate/migrate manually during backend verification.

## 4. Final Applied OTP Policy

- OTP validity: 5 minutes.
- Resend cooldown: 60 seconds.
- Per-phone hourly OTP cap: 3/hour.
- Per-phone daily OTP cap: 5/day.
- Per-IP hourly OTP cap: 10/hour.
- Global daily OTP cap foundation: 500/day, in memory.
- Wrong verification attempts: 5 per OTP challenge.
- Access token TTL: remains 15 minutes.
- Refresh session TTL: changed from 30 days to 90 days.
- Default channel: `whatsapp`.
- Fallback channel: `sms`.
- No OTP required for public browsing.

Config defaults added without requiring new env files:

- `OTP_RESEND_COOLDOWN_SECONDS` default `60`
- `OTP_PHONE_HOURLY_LIMIT` default `3`
- `OTP_PHONE_DAILY_LIMIT` default `5`
- `OTP_IP_HOURLY_LIMIT` default `10`
- `OTP_GLOBAL_DAILY_LIMIT` default `500`
- `OTP_DEFAULT_CHANNEL` default `whatsapp`
- `OTP_FALLBACK_CHANNEL` default `sms`

## 5. Endpoint Contract Changes

`POST /user-auth/request-otp` remains backward compatible:

```json
{ "phone": "0912345678" }
```

It now also accepts:

```json
{
  "phone": "0912345678",
  "reason": "favorite_offer",
  "preferredChannel": "whatsapp"
}
```

Supported reasons:

- `favorite_offer`
- `favorite_store`
- `favorite_category`
- `reminder`
- `profile`
- `session_refresh`
- `marketing_preferences`

Supported channels:

- `whatsapp`
- `sms`

If `preferredChannel` is missing, the request defaults to `whatsapp`. If `reason` is missing, the request defaults to `profile`.

Development mode still returns `developmentOtp`. Production mode still does not return the OTP code.

## 6. Provider Abstraction Summary

Added `OtpProviderService` with an internal `OtpChannelProvider` contract.

Provider input includes:

- normalized phone
- OTP code
- channel
- reason
- requestId

Provider output includes:

- `status`: `mocked`, `sent`, or `failed`
- optional `providerMessageId`
- optional `providerErrorCode`

Current implementation is local/mock only and never sends external messages.

Future sprints can plug in:

- WhatsApp Business provider
- SMS gateway provider

## 7. Guardrails Implemented

Implemented:

- 60-second resend cooldown using existing OTP challenge records.
- Per-phone hourly limit of 3/hour using database challenge counts.
- Per-phone daily limit of 5/day using database challenge counts.
- Per-IP hourly limit reduced to 10/hour using existing in-memory abuse protection.
- Global daily cap foundation of 500/day using in-memory abuse protection.
- Channel validation.
- Reason validation.
- Existing max verification attempts of 5 preserved.
- Expired, consumed, or maxed-out challenges remain invalid.
- Existing refresh rotation and logout behavior preserved.

Deferred / limitations:

- Global daily cap is in memory and is acceptable only for local/MVP single-instance use.
- Per-IP limit is in memory and is not enough for multi-instance production.
- No Redis/distributed rate-limit store was added.
- No provider delivery webhook/status reconciliation was added.
- No admin alerting UI/process was added.

## 8. Audit Logging Changes

`user_otp_requested` now records OTP request metadata through the existing audit service shape:

- phone hash, not full phone
- channel
- reason
- provider status
- IP
- user agent
- requestId

OTP code is not logged.

Existing auth events remain:

- `user_otp_requested`
- `user_otp_failed`
- `user_otp_verified`
- `user_login_success`
- `user_refresh_token_rotated`
- `user_logout`

## 9. Backward Compatibility Confirmation

Preserved:

- Existing development OTP request with `{ "phone": "0912345678" }`.
- Existing OTP verify flow.
- Existing refresh/logout/me behavior.
- Existing authenticated user role behavior.
- Existing favorites endpoints.
- Existing admin/merchant auth behavior, except refresh session TTL is shared and now 90 days.
- Existing public browsing behavior.

## 10. Production Caveats

- No real WhatsApp provider is integrated.
- No real SMS provider is integrated.
- No real WhatsApp message is sent.
- No real SMS message is sent.
- Provider pricing and approval remain pending.
- WhatsApp templates remain pending.
- In-memory IP/global caps are not sufficient for multi-instance production.
- Prisma migration/generate were not run in Codex.

## 11. Commands Run

Read-only inspection commands only:

- `Get-Content`
- `Select-String`
- `Get-ChildItem`
- `rg`

No builds, tests, dev servers, Prisma commands, migrations, seed commands, package installs, provider calls, SMS sends, WhatsApp sends, or destructive commands were run.

## 12. Manual Backend Verification Steps

When ready, run backend verification locally:

1. Run Prisma migration/generate according to backend workflow.
2. Start backend normally.
3. Request OTP with only phone:

```json
{ "phone": "0912345678" }
```

4. Confirm dev response includes `developmentOtp` only outside production.
5. Verify OTP successfully.
6. Request OTP with:

```json
{
  "phone": "0912345678",
  "reason": "favorite_offer",
  "preferredChannel": "whatsapp"
}
```

7. Confirm accepted.
8. Request OTP again within 60 seconds.
9. Confirm cooldown/rate-limit error and no new OTP is created.
10. Exceed 3 requests/hour for the same phone.
11. Confirm safe rate-limit error.
12. Exceed 5 requests/day for the same phone if practical.
13. Confirm safe daily-limit error.
14. Try invalid reason.
15. Confirm validation error.
16. Try invalid channel.
17. Confirm validation error.
18. Confirm by code inspection that production mode does not return OTP code.
19. Confirm refresh session expiry uses 90 days.
20. Confirm public browsing endpoints were not changed.

## 13. Explicit Confirmations

- No real SMS sent.
- No real WhatsApp sent.
- No User App modified.
- No Merchant Panel modified.
- No Admin Panel modified.
- No public browsing behavior changed.
- No package additions.
- No destructive commands used.
- Product spelling remains Affario.

## 14. Recommended Next Sprint

Sprint 7.7 - User App OTP Login UX + Session Handling.

Recommended focus:

- Wire Flutter User App login/OTP screens to backend development OTP.
- Add token/session handling.
- Keep public browsing unauthenticated.
- Do not implement full favorites until auth/session UX is verified.
