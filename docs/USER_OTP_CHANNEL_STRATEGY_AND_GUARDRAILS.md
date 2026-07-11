# Affario User OTP Channel Strategy and Guardrails

## 1. Executive Summary

Affario should keep browsing public and delay user authentication until the user takes an action that benefits from an account, such as saving an offer, following a store, saving a category, setting a reminder, or enabling future personalized alerts.

Recommended MVP direction:

- Use WhatsApp OTP as the preferred channel if provider approval, pricing, and delivery quality are acceptable.
- Keep SMS as a fallback channel only, not the default.
- Do not require login for public browsing, search, stores, categories, or offer details.
- Use long-lived refresh sessions after OTP verification to avoid repeated OTP sends and unnecessary message cost.
- Build a provider abstraction before production integration so Affario is not locked into one WhatsApp/SMS vendor.

The current backend already has a local/dev OTP foundation and authenticated favorites APIs. The Flutter User App currently has placeholder login/OTP/favorites screens and does not yet store tokens or call the backend user-auth APIs.

## 2. Current Backend Capability Audit

Relevant files:

- `backend/src/user-auth/user-auth.controller.ts`
- `backend/src/user-auth/user-auth.service.ts`
- `backend/src/user-auth/dto/user-auth.dto.ts`
- `backend/src/users/users.controller.ts`
- `backend/src/users/users.service.ts`
- `backend/src/auth/auth.service.ts`
- `backend/src/abuse-protection/abuse-protection.service.ts`
- `backend/prisma/schema.prisma`

Current OTP endpoints:

- `POST /user-auth/request-otp`
- `POST /user-auth/verify-otp`
- `POST /user-auth/refresh`
- `POST /user-auth/logout`
- `GET /user-auth/me`

Current OTP behavior:

- OTP is local/dev-oriented and provider-free.
- No SMS provider is integrated.
- No WhatsApp provider is integrated.
- In non-production mode, `request-otp` returns `developmentOtp` in the API response.
- Production mode does not return the OTP code from the current service.
- Codes are generated server-side as six digits.
- Codes are stored hashed with HMAC using `OTP_HASH_SECRET`, falling back to refresh secret/local dev secret.
- OTP TTL is 5 minutes.
- Previous unconsumed challenges for the same phone are consumed before creating a new challenge.
- Verification increments `attempts` on failed verification.
- Each challenge has `maxAttempts = 5`.
- Successful verification consumes the challenge, upserts a `user`, marks the phone verified, and returns access/refresh tokens.

Current phone validation:

- DTO validates Libya-style numbers with `^(\+218|0)?9[1-6]\d{7}$`.
- Service normalizes to `+218...`.
- The service accepts `+2189...`, `09...`, or `9...` style input once DTO validation passes.

Current abuse protection:

- OTP request throttling exists in memory:
  - per phone: 5 requests/hour
  - per IP: 20 requests/hour
- Verification attempts are limited per challenge by database fields.
- There is no durable distributed rate-limit store yet.
- There is no explicit 60-second resend cooldown yet.
- There is no per-phone daily cap yet.
- There is no global daily spend/message cap yet.
- There is no provider-channel-specific limit yet.
- There is no CAPTCHA/challenge flow.
- Current audit events include `user_otp_requested`, `user_otp_failed`, `user_otp_verified`, `user_login_success`, `user_refresh_token_rotated`, and `user_logout`.

Current session/token behavior:

- Access token TTL is 15 minutes.
- Refresh session TTL is 30 days.
- Refresh tokens are signed with the refresh secret.
- Refresh token hashes are stored in `user_sessions`.
- Refresh rotates the session and revokes the old session.
- Logout revokes the current session when an access token with session id is provided.
- Suspicious refresh attempts are counted in memory.

Current user/favorites endpoints:

- `GET /users/me`
- `PATCH /users/me`
- `GET /users/me/favorites/offers`
- `POST /users/me/favorites/offers/:id`
- `DELETE /users/me/favorites/offers/:id`
- `GET /users/me/favorites/stores`
- `POST /users/me/favorites/stores/:id`
- `DELETE /users/me/favorites/stores/:id`
- `GET /users/me/favorites/categories`
- `POST /users/me/favorites/categories/:id`
- `DELETE /users/me/favorites/categories/:id`
- `POST /users/me/suggest-stores`
- `GET /users/me/suggest-stores`

Favorites require authenticated `user` role access. Offer favorites use public offer detail checks, so non-publishable offers are not favorited through the normal path.

## 3. Current User App Auth/Favorites Audit

Relevant files:

- `apps/user_app/lib/features/auth/login_screen.dart`
- `apps/user_app/lib/features/auth/otp_screen.dart`
- `apps/user_app/lib/features/favorites/favorites_screen.dart`
- `apps/user_app/lib/features/menu/menu_screen.dart`
- `apps/user_app/lib/app/router/app_routes.dart`
- `apps/user_app/lib/app/router/app_shell.dart`

Current state:

- Login and OTP screens exist but are placeholder/demo screens.
- They do not call `/user-auth/request-otp` or `/user-auth/verify-otp`.
- No access token or refresh token storage exists in the User App.
- No secure session persistence exists yet.
- Favorites tab is visual-only and points users toward future login.
- Menu has mock login state only; it is not connected to backend user auth.
- Save/favorite actions are currently placeholders.

Recommended future login prompt moments:

- First save offer.
- First follow store.
- First save category.
- First reminder.
- First time enabling personalized alerts or marketing preferences.

Current UX gaps:

- No real OTP request/verify flow.
- No token/session handling.
- No authenticated user profile state.
- No favorite add/remove/list integration.
- Some existing placeholder Arabic strings may still need a cleanup pass before production UI acceptance.

## 4. Recommended Channel Strategy

### Recommendation

Use WhatsApp-first OTP for the User App if provider support, approval, pricing, and Libya delivery quality are acceptable. Keep SMS as a fallback channel only after WhatsApp failure or explicit user request.

Do not require OTP for browsing. Require OTP only when the user tries to save, follow, set reminders, manage preferences, or use personalized features.

### Why WhatsApp-First May Fit Affario

Potential advantages:

- Strong consumer familiarity in Libya.
- Often more trusted and noticeable than generic SMS.
- Better UX if the provider supports reliable OTP templates.
- Could support future service notifications with user consent.

Risks:

- WhatsApp Business template approval is required.
- Provider setup and review can slow launch.
- Pricing varies by provider, market, and message category.
- Delivery can still fail for users without WhatsApp or with unreachable accounts.
- Production compliance and opt-in wording must be reviewed.

### Why Not SMS-Only

SMS-only is simple conceptually, but it can create serious MVP cost and abuse risk:

- OTP abuse directly maps to SMS spend.
- SMS delivery quality can vary.
- SMS messages can be farmed by repeated attempts unless rate limits are strict.
- Users may distrust unexpected SMS messages if wording is weak.

SMS should remain available as a fallback because it reaches users who cannot receive WhatsApp, but it should have stricter limits and monitoring.

### Why Not WhatsApp-Only

WhatsApp-only can block users who:

- Do not use WhatsApp.
- Cannot receive WhatsApp messages at that moment.
- Are affected by provider/template/delivery failures.

For MVP, WhatsApp-only is acceptable only for a limited pilot, not as the long-term recommended production path.

### Future Alternatives

- Email OTP is not ideal for a Libya consumer discounts MVP because phone identity is more natural for mobile offers, reminders, and local store engagement.
- Magic links may become useful later after production domains and deep links are finalized.
- Device/session persistence should reduce repeated OTP prompts after the first verified login.

## 5. Fallback Policy

Recommended OTP send flow:

1. User triggers an auth-required action.
2. App explains the benefit and asks for phone number.
3. Backend validates and normalizes the Libya phone number.
4. Backend attempts WhatsApp OTP if available and within limits.
5. If WhatsApp fails, is unavailable, or user explicitly requests SMS, allow SMS fallback subject to stricter limits.
6. Never reveal whether the phone is already registered.
7. Return a generic success response such as “If the number can receive codes, a code was sent.”

Fallback must not silently spam both channels. Send one channel at a time.

## 6. Progressive Login Policy

Public without login:

- Home.
- Public offer list.
- Public offer details.
- Public stores.
- Public store details.
- Categories.
- Search/filter.

Login required:

- Save offer.
- Follow/save store.
- Save category.
- Set reminder.
- Manage profile.
- Manage notification or marketing preferences.

Preferred UX:

- Ask at the moment of intent.
- Explain the user benefit.
- Avoid aggressive marketing language.
- Do not ask for name, city, or preferences during the first OTP unless necessary.

## 7. Abuse and Cost Guardrails

Recommended MVP limits:

- Libya phone validation only unless product decides otherwise.
- Normalize `09xxxxxxxx` and `9xxxxxxxx` to `+2189xxxxxxxx`.
- Reject invalid prefixes/lengths.
- Per-phone resend cooldown: 60 seconds.
- Per-phone hourly limit: 3 OTP requests/hour.
- Per-phone daily limit: 5-8 OTP requests/day.
- Per-IP hourly limit: 10 OTP requests/hour.
- Per-device/session limit when a stable anonymous device/session id exists.
- OTP verification limit: 5 wrong attempts per challenge.
- Temporary lockout: 15-30 minutes after repeated failed verifies or send abuse.
- Global daily spend/message cap.
- Admin alert threshold when sends spike by channel, IP range, or phone prefix.
- Separate stricter SMS limits if WhatsApp is cheaper or less abused in practice. Do not assume pricing before provider quotes.

Audit/logging:

- Log phone hash, not full phone where possible.
- Log channel, reason, status, IP, user agent, requestId, provider correlation id if available, and timestamp.
- Do not log OTP codes in production.
- In local/dev, expose the OTP only through explicit development mode behavior.

Additional future guardrails:

- CAPTCHA or lightweight challenge if abuse appears.
- Redis/distributed rate limit store.
- Provider spend webhook or daily reconciliation.
- Country/prefix anomaly detection.

## 8. OTP Reason and Context Strategy

OTP requests should include a reason so abuse controls, audit logs, and UX copy can be tuned.

Recommended reasons:

- `favorite_offer`
- `favorite_store`
- `favorite_category`
- `reminder`
- `profile`
- `session_refresh`
- `marketing_preferences`

Reason usage:

- `favorite_offer`: first save offer action.
- `favorite_store`: first follow/save store action.
- `favorite_category`: first save category action.
- `reminder`: first reminder action.
- `profile`: profile access or update.
- `session_refresh`: rare re-auth when refresh is expired or revoked.
- `marketing_preferences`: explicit preference setup.

Arabic UX copy examples:

- `احفظ عروضك المفضلة وتابعها من أي جهاز`
- `أدخل رقم هاتفك لتفعيل المفضلة`
- `سنرسل رمز تحقق لمرة واحدة`
- `لن نطلب الرمز مرة أخرى إلا عند الحاجة`
- `يمكنك متابعة التصفح بدون تسجيل`
- `لن نستخدم رقمك للتسويق إلا بعد موافقتك`

## 9. Session and Token Strategy

Recommended behavior:

- OTP verification creates an access token and refresh token.
- Access token remains short-lived.
- Refresh session remains longer-lived to avoid repeated OTP sends.
- User App should silently refresh where possible.
- Ask for OTP only when refresh token is missing, expired, revoked, or risky.
- Do not ask for OTP on every app open.
- Logout clears local tokens and revokes the backend session.

Storage recommendation:

- Flutter should use secure token storage when the package decision is made.
- Until then, do not implement production auth storage with plain mock state.
- Web storage can be used cautiously for local development, but native mobile should prefer secure storage.
- A future sprint should decide and add the secure storage package explicitly.

## 10. Provider Abstraction

Backend should introduce a provider abstraction before integrating any vendor.

Concept:

```ts
interface OtpChannelProvider {
  sendOtp(input: {
    phone: string;
    code: string;
    channel: 'whatsapp' | 'sms';
    reason: string;
    requestId?: string;
  }): Promise<{
    status: 'sent' | 'failed';
    providerMessageId?: string;
    errorCode?: string;
  }>;
}
```

Provider options to evaluate:

- WhatsApp Business Platform provider.
- SMS gateway.
- Local Libyan SMS aggregator.

Environment/config should choose:

- local/dev mock provider
- production WhatsApp provider
- production SMS fallback provider

Production rules:

- Never log OTP codes in normal logs.
- Avoid deeply coupling business logic to a vendor SDK.
- Store provider status and correlation ids for support/debugging.
- Keep fallback logic outside individual provider classes.

## 11. Data and API Recommendations

Current schema already includes:

- `user_otp_challenges`
- `user_sessions`
- `favorite_deals`
- `followed_stores`
- `favorite_categories`

Recommended future additions or extensions:

- OTP challenge/channel fields:
  - normalized phone
  - phone hash
  - channel
  - reason
  - code hash
  - expiresAt
  - consumedAt
  - failedAttempts/attempts
  - IP/userAgent
  - status
  - provider message id
  - provider error code
- User marketing/preferences:
  - marketing opt-in status
  - notification preferences
  - preferred city/area later
- Abuse counters:
  - Redis recommended later if available
  - database fallback acceptable for MVP
  - global daily channel counters

Recommended API contracts:

- `POST /user-auth/request-otp`
- `POST /user-auth/verify-otp`
- `POST /user-auth/refresh`
- `POST /user-auth/logout`
- `GET /user-auth/me`
- `GET/PATCH /users/me`
- `/users/me/favorites/...`

Recommended `request-otp` body later:

```json
{
  "phone": "0912345678",
  "reason": "favorite_offer",
  "preferredChannel": "whatsapp"
}
```

Response should remain generic and must not reveal account existence.

## 12. Privacy and Marketing Considerations

Principles:

- Collect phone only when needed.
- Explain why the phone is requested.
- Do not combine OTP consent with marketing consent.
- Marketing/personalized alerts require separate opt-in.
- Keep audit data useful but avoid logging full OTP codes.
- Review Libya-specific telecom, privacy, WhatsApp Business, and SMS provider requirements before production.

This document is not a legal compliance claim. Legal/privacy review remains an open task before launch.

## 13. Known Open Decisions

- Final WhatsApp provider.
- Final SMS fallback provider.
- Real WhatsApp/SMS pricing and approval timelines.
- Whether SMS fallback is automatic after provider failure or user-triggered only.
- Production message templates and Arabic wording.
- Secure storage package for Flutter mobile.
- Whether to add anonymous device/session id for pre-login rate limits.
- Daily OTP spend/message cap value.
- Admin alert destination and operations process.

## 14. Next Implementation Sprints

### Sprint 7.6 - Backend OTP Guardrails + Provider Abstraction Foundation

Scope:

- Add `OtpChannelProvider` abstraction.
- Add local/dev provider.
- Add channel/reason contract.
- Add cooldown, daily cap, stricter per-IP/per-phone limits.
- Add provider status logging fields if schema changes are approved.

Acceptance criteria:

- Existing dev OTP remains usable locally.
- No production OTP code logging.
- Request reasons are validated.
- Abuse limits are durable enough for MVP or clearly documented.

Do not:

- Integrate a paid provider yet unless provider decision is finalized.
- Implement Flutter UI.

### Sprint 7.7 - User App OTP Login UX + Session Handling

Scope:

- Replace placeholder login/OTP screens with real request/verify flow.
- Add token/session handling.
- Add silent refresh.
- Add progressive login prompt for first auth-required action.

Acceptance criteria:

- User can request/verify OTP in development mode.
- Access token works for `/user-auth/me`.
- Refresh/logout works.
- Public browsing remains unauthenticated.

Do not:

- Implement full favorites yet.
- Add marketing opt-in beyond copy placeholders.

### Sprint 7.8 - Authenticated Favorites Integration

Scope:

- Wire save offer, follow store, save category.
- Favorites tab reads backend favorites.
- Prompt login at the moment of saving/following.

Acceptance criteria:

- Authenticated user can add/remove/list favorites.
- Non-publishable offers cannot be favorited.
- Logout clears local session and auth UI state.

Do not:

- Implement reminders or marketing alerts yet.

### Sprint 7.9 - Favorites QA + Abuse/Cost Smoke Tests

Scope:

- QA auth/favorites flows.
- Smoke-test abuse guardrails.
- Validate copy, empty states, and error states.
- Document provider production-readiness checklist.

Acceptance criteria:

- Rate limit responses are readable.
- Token expiry UX is acceptable.
- Public browsing remains stable.
- No OTP required for browsing.

Do not:

- Claim provider cost/compliance readiness without real provider verification.
