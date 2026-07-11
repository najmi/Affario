# Sprint 4.2 Merchant, Branches, And Offer APIs Report

## A. Overall Status

Status: PASS.

Sprint 4.2 implements the backend merchant ownership foundation for Affario:
merchant profile access, assigned-store access, branch management, offer
management, ownership checks, audit logging for merchant mutations, seed data,
and e2e coverage.

## B. Files Changed

Backend source:

- `src/app.module.ts`
- `src/audit-logs/audit-logs.service.ts`
- `src/merchant/merchant-api.module.ts`
- `src/merchant/merchant-api.controller.ts`
- `src/merchant/merchant-api.service.ts`
- `src/merchant/dto/merchant-api.dto.ts`

Database and seed:

- `prisma/seed.ts`

Tests:

- `tests/e2e/app.e2e-spec.ts`

Documentation:

- `README.md`
- `SPRINT_4_2_MERCHANT_OFFERS_REPORT.md`

Auth verification patch:

- `src/main.ts`
- `src/common/constants/swagger.constants.ts`
- `src/common/guards/auth.guard.ts`
- `src/auth/auth.controller.ts`
- `src/admin/audit-logs/admin-audit-logs.controller.ts`
- `src/merchant/merchant-api.controller.ts`

## C. Endpoints Implemented

- `GET /merchant/me`
- `GET /merchant/store`
- `GET /merchant/branches`
- `POST /merchant/branches`
- `PATCH /merchant/branches/:id`
- `DELETE /merchant/branches/:id`
- `GET /merchant/offers`
- `GET /merchant/offers/:id`
- `POST /merchant/offers`
- `PATCH /merchant/offers/:id`
- `PATCH /merchant/offers/:id/status`

All responses use the standard success envelope with `requestId`.

## D. Ownership Rules Implemented

- Merchant APIs require `merchant_owner` or `merchant_staff`.
- Merchant users are scoped through active `merchant_user_stores`
  assignments.
- `merchant_owner` can create/update/disable branches and manage owned offers.
- `merchant_staff` can read assigned merchant data but cannot mutate branches
  or offers.
- Merchant users can only access branches and offers belonging to their own
  assigned store.
- Cross-merchant branch/offer access returns 404 to avoid leaking ownership.
- Admin users are not treated as merchant users under `/merchant` routes.

## E. Branch API Result

Result: PASS.

- List branches from PostgreSQL for the assigned store.
- Create branches for the assigned store.
- Update owned branches.
- Soft-disable owned branches with status `inactive`.
- Validate city, area, phone, address, and coordinates.
- Deny cross-merchant branch updates.

## F. Offer API Result

Result: PASS.

- List offers from PostgreSQL for the assigned store.
- Read owned offer detail.
- Create merchant offers as `draft`.
- Update owned offers.
- Change merchant-owned offer status within merchant-allowed statuses.
- Merchant users cannot force `active` status.
- Validate date range, category, optional subcategory, branch ownership,
  discount percentage, and price drop rules.

Known data-model gap:

- The current Prisma `Deal` model has no `subcategoryId` column. The API
  validates optional `subcategoryId` against the selected category but does not
  persist it until the approved data model adds the field.

## G. Audit Log Behavior

Audit events recorded:

- `branch_created`
- `branch_updated`
- `branch_disabled`
- `offer_created`
- `offer_updated`
- `offer_status_changed`
- `unauthorized_ownership_access_attempt`

Audit logs include role, entity type, entity id, request id, IP address, user
agent, and safe old/new values where applicable.

## H. Tests Run And Results

Commands run:

```powershell
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run build
npm run lint
npm run test
npm run test:e2e
```

Results:

- Prisma generate: PASS.
- Prisma migrate dev: PASS, schema already in sync.
- Prisma db seed: PASS.
- Build: PASS.
- Lint: PASS.
- Unit tests: PASS, 4 suites, 7 tests.
- E2E tests: PASS, 1 suite, 8 tests.

E2E coverage includes:

- MERCHANT_OWNER can read `/merchant/me`.
- MERCHANT_OWNER can read own store.
- MERCHANT_OWNER can create branch.
- MERCHANT_OWNER can update own branch.
- MERCHANT_OWNER can soft-disable own branch.
- MERCHANT_OWNER cannot update another merchant's branch.
- MERCHANT_OWNER can create offer.
- MERCHANT_OWNER can update own offer.
- MERCHANT_OWNER cannot update another merchant's offer.
- MERCHANT_STAFF can read own store and cannot create branch.
- Unauthenticated merchant requests return 401.
- Sprint 4.1 refresh/logout behavior remains passing.
- Sprint 4.1 admin audit-log RBAC remains passing.
- Fresh SUPER_ADMIN access token authenticates `GET /auth/me`.
- Fresh MERCHANT_OWNER access token authenticates `GET /auth/me`.

## I. Smoke Check Results

Automated e2e smoke checks and live backend smoke checks passed against
PostgreSQL-backed data.

Verified:

- Merchant owner login works.
- Merchant staff login works.
- `/merchant/me` returns safe merchant profile and assigned store.
- `/merchant/store` returns assigned store and branch count.
- Branch create/update uses real PostgreSQL data.
- Branch soft-disable uses real PostgreSQL data.
- Offer create/update/status uses real PostgreSQL data.
- Cross-merchant branch/offer access is denied safely.

Live smoke status codes:

- `GET /health`: 200.
- MERCHANT_OWNER login: 201.
- MERCHANT_STAFF login: 201.
- `GET /merchant/me` without token: 401.
- `GET /merchant/me` with MERCHANT_OWNER token: 200.
- `GET /merchant/store` with MERCHANT_OWNER token: 200.
- `POST /merchant/branches` with MERCHANT_OWNER token: 201.
- `PATCH /merchant/branches/:id` with MERCHANT_OWNER token: 200.
- `PATCH /merchant/branches/:id` for another merchant branch: 404.
- `POST /merchant/offers` with MERCHANT_OWNER token: 201.
- `PATCH /merchant/offers/:id` with MERCHANT_OWNER token: 200.
- `PATCH /merchant/offers/:id` for another merchant offer: 404.
- `POST /merchant/branches` with MERCHANT_STAFF token: 403.

Audit verification:

- `branch_created`: recorded.
- `branch_updated`: recorded.
- `branch_disabled`: recorded.
- `offer_created`: recorded.
- `offer_updated`: recorded.
- `offer_status_changed`: recorded.
- `unauthorized_ownership_access_attempt`: recorded.

## J. Scope Compliance

- No Flutter user app files were modified.
- No Merchant Panel UI files were modified.
- No Admin Panel UI files were modified.
- Product spelling remains Affario with double f.
- Work stayed within backend, database, REST API, security, ownership, tests,
  and documentation scope.

## K. Known Gaps

- Image upload binary handling remains future work.
- Full admin offer approval workflow remains future work.
- Full public offer publishing behavior remains future work.
- Merchant offer `subcategoryId` is validated but not persisted because the
  current Prisma `Deal` model does not include that column.
- Persistent/distributed abuse throttling remains future work.
- Prisma `package.json#prisma` deprecation warning is non-blocking and should
  be handled before Prisma 7.

## L. Final Recommendation

ACCEPT Sprint 4.2 and move to the next backend sprint.

## M. Auth Regression Verification

### Reported Cause

The reported fresh-access-token 401 could not be reproduced against the
current backend source and PostgreSQL database.

The auth code-path audit confirmed:

- Access tokens are signed and verified with `JWT_ACCESS_SECRET`.
- Refresh tokens are signed and verified separately with
  `JWT_REFRESH_SECRET`.
- Login returns distinct `accessToken` and `refreshToken` values.
- `GET /auth/me` runs through the global access-token guard.
- A newly created session is stored with `revokedAt = null`.
- Merchant principal loading succeeds for
  `merchant.owner@affario.local`.
- Sprint 4.2 added `MerchantApiModule` but did not replace the auth guard,
  decorators, token verification, principal loading, or session revocation
  behavior.

The evidence is consistent with a stale pre-patch backend process or stale
Swagger authorization state rather than a Sprint 4.2 JWT/session regression.
The only 401 observed during command-line verification followed a malformed
curl login request that returned 400 and therefore supplied no token; it was
not an auth-token rejection.

### Fix Applied

- Swagger now uses one explicit named `access-token` HTTP bearer scheme.
- Protected auth, merchant, and admin controllers reference the same scheme.
- The global auth guard accepts standards-compliant Bearer headers using
  case-insensitive scheme matching and safe whitespace handling.
- Added explicit MERCHANT_OWNER login-to-`GET /auth/me` e2e regression
  coverage.

### PowerShell And Curl Verification

Using `curl.exe` against a newly started backend:

- `POST /auth/login` as `merchant.owner@affario.local`: 201.
- Access token returned: PASS.
- Refresh token returned: PASS.
- Access and refresh tokens are distinct: PASS.
- `GET /auth/me` with the returned access token: 200.
- Returned role: `merchant_owner`.

### Final Verification Results

- Prisma generate: PASS.
- Prisma migrate dev: PASS, schema already in sync.
- Prisma seed: PASS.
- Build: PASS.
- Lint: PASS.
- Unit tests: PASS, 4 suites and 7 tests.
- E2E tests: PASS, 1 suite and 8 tests.
- Refresh token rotation: PASS.
- Logout session invalidation: PASS.
- Audit logs without token: 401 PASS.
- Audit logs with SUPER_ADMIN: 200 PASS.
- Audit logs with MERCHANT_OWNER: 403 PASS.
- No Flutter user app files modified.
- No Merchant Panel UI files modified.
- No Admin Panel UI files modified.
