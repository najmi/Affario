# Sprint 4.5 User Identity And Favorites Report

## A. Overall Status

Status: PASS WITH MINOR GAPS.

Sprint 4.5 implements phone OTP user identity, JWT sessions, self-profile APIs,
offer/store/category favorites, authenticated store suggestions, abuse
controls, audit events, and regression coverage without changing merchant,
admin, public, or UI behavior.

## B. Files Changed

Backend source:

- `src/app.module.ts`
- `src/abuse-protection/abuse-protection.service.ts`
- `src/audit-logs/audit-logs.service.ts`
- `src/auth/auth.service.ts`
- `src/config/configuration.ts`
- `src/public-api/public-api.module.ts`
- `src/user-auth/dto/user-auth.dto.ts`
- `src/user-auth/user-auth.controller.ts`
- `src/user-auth/user-auth.module.ts`
- `src/user-auth/user-auth.service.ts`
- `src/users/dto/users.dto.ts`
- `src/users/users.controller.ts`
- `src/users/users.module.ts`
- `src/users/users.service.ts`

Database and environment:

- `.env.example`
- `prisma/schema.prisma`
- `prisma/migrations/20260624095931_user_identity_favorites_suggestions/migration.sql`

Tests and documentation:

- `tests/e2e/app.e2e-spec.ts`
- `README.md`
- `SPRINT_4_5_USER_IDENTITY_FAVORITES_REPORT.md`

## C. Database And Schema Changes

Added:

- `user_otp_challenges`
  - normalized phone
  - HMAC OTP hash
  - expiry
  - attempt count and maximum
  - consumed timestamp
  - request IP
- `favorite_categories`
  - unique `(user_id, category_id)`
- optional `store_requests.google_maps_url`

Existing approved tables are reused:

- `users`
- `user_sessions`
- `favorite_deals`
- `followed_stores`
- `store_requests`
- `store_request_submissions`

Existing offer/store favorite unique constraints remain enforced.

## D. Endpoints Implemented

User auth:

- `POST /user-auth/request-otp`
- `POST /user-auth/verify-otp`
- `POST /user-auth/refresh`
- `POST /user-auth/logout`
- `GET /user-auth/me`

User profile:

- `GET /users/me`
- `PATCH /users/me`

Favorites:

- `GET /users/me/favorites/offers`
- `POST /users/me/favorites/offers/:offerId`
- `DELETE /users/me/favorites/offers/:offerId`
- `GET /users/me/favorites/stores`
- `POST /users/me/favorites/stores/:storeId`
- `DELETE /users/me/favorites/stores/:storeId`
- `GET /users/me/favorites/categories`
- `POST /users/me/favorites/categories/:categoryId`
- `DELETE /users/me/favorites/categories/:categoryId`

Store suggestions:

- `POST /users/me/suggest-stores`
- `GET /users/me/suggest-stores`

## E. OTP And Session Behavior

- Libyan phone numbers are validated and normalized to `+218...`.
- OTP challenges expire after five minutes.
- OTP values are persisted only as HMAC hashes.
- Challenges allow at most five verification attempts.
- Successful verification consumes the challenge and creates or finds a user.
- User access and refresh tokens use the existing Sprint 4.1 infrastructure.
- Refresh rotates and revokes the previous session.
- Logout revokes the current session.
- Merchant/admin password login remains unchanged.

Development mode returns `developmentOtp` for local verification. Production
mode omits the OTP from the response. SMS delivery is deferred.

## F. User Profile

- Users can read and update only their own profile.
- Safe fields include name, phone, preferred city, area, and verification time.
- Phone changes are not accepted.
- Preferred city and area are validated against active controlled values.
- Notification preferences are deferred because the approved schema has no
  preference fields.

## G. Favorites

- Publishable offers can be favorited.
- Draft, pending, rejected, paused, expired, future, inactive-store, and
  inactive-branch offers cannot be favorited.
- Favorite offer lists exclude offers that later become unavailable.
- Only active stores and active categories can be favorited.
- Duplicate adds and missing deletes are idempotent.
- Favorites are always scoped to the authenticated user.
- Favorite responses reuse public-safe offer and store representations.

## H. Suggested Stores

- Authentication is required.
- Store name and city are required.
- Area and category are optional controlled values.
- At least one of address or notes is required.
- Phone and social/Google Maps links are optional and validated.
- Coordinates are not required and remain future technical fields.
- Duplicate active requests aggregate demand through `requestCount` and create
  a user-owned `store_request_submission`.
- Users can list only their own submissions.
- `user_suggested_store_created` is audited.

## I. Security And Abuse Protection

- OTP request limits apply by normalized phone and IP.
- OTP verification attempts persist on the challenge.
- Suggested-store limits apply per authenticated user.
- Invalid OTP responses do not disclose whether a user exists.
- OTP, password, and refresh-token plaintext values are never persisted.
- Access checks require principal type and role `user`.
- User payloads do not expose password hashes, refresh hashes, sessions,
  permissions, role internals, merchant records, admin notes, or audit logs.

Audit actions verified:

- `user_otp_requested`
- `user_otp_verified`
- `user_otp_failed`
- `user_login_success`
- `user_logout`
- `user_refresh_token_rotated`
- `user_suggested_store_created`

## J. Verification Results

- Prisma generate: PASS.
- Prisma migrate dev: PASS, schema synchronized.
- Prisma db seed: PASS.
- Build: PASS.
- Lint: PASS.
- Unit tests: PASS, 4 suites and 7 tests.
- E2E tests: PASS, 1 suite and 11 tests.

E2E coverage includes valid/invalid/expired OTP, OTP rate limiting, refresh,
logout, both user profile routes, all favorite types, favorite idempotency,
cross-user isolation, store suggestion validation/persistence, audit actions,
public anonymous access, and Sprint 4.1-4.4 regressions.

## K. Smoke Check Results

Live compiled-backend verification:

- OTP request: 201.
- Development OTP returned: PASS.
- OTP verification: 201.
- `GET /user-auth/me`: 200.
- `GET /users/me`: 200.
- Publishable offer favorite: 201.
- Suggested store creation: 201 with status `new`.
- Public home without authentication: 200.
- Logout: PASS.
- Old access token after logout: 401.
- Sensitive fields absent: PASS.

## L. Scope Compliance

- No Flutter user app files modified.
- No Merchant Panel UI files modified.
- No Admin Panel UI files modified.
- Product spelling remains Affario with double f.

## M. Known Gaps

- External production SMS delivery is not integrated.
- Rate-limit counters are process-local and require Redis/distributed storage
  before scaled production.
- Notification preferences are not modeled.
- Phone number changes require a future verified-phone transition.
- Suggested-store admin review APIs remain future work.
- Google Maps URL parsing and coordinate extraction are deferred.
- Map-picker/admin coordinate verification is future work.
- Distance ranking and near-me sorting are not implemented.
- Prisma `package.json#prisma` deprecation warning remains non-blocking and
  should be addressed before Prisma 7.

## N. Final Recommendation

ACCEPT Sprint 4.5 and proceed to the next approved backend sprint.
