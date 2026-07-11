# Sprint 4.1 Auth, Users, RBAC, And Ownership Report

## A. Summary

Status: PASS.

Sprint 4.1 implemented the real Affario backend authentication foundation:
JWT access tokens, refresh token sessions, password hashing, safe user
responses, role and permission loading, guards/decorators, audit events, basic
abuse protection, and protected admin audit-log access.

Final verification result: PASS.

- SUPER_ADMIN login: PASS.
- `/auth/me` with SUPER_ADMIN token: PASS.
- `/admin/audit-logs` with SUPER_ADMIN token: PASS, returns 200.
- `/admin/audit-logs` without token: PASS, returns 401.
- MERCHANT_OWNER login: PASS.
- MERCHANT_STAFF login: PASS.
- `/admin/audit-logs` with merchant token: PASS, returns 403.
- `/auth/refresh` with valid refresh token and no Authorization header: PASS.
- `/auth/logout`: PASS.
- Reusing old refresh token after logout: PASS, returns 401.
- Build: PASS.
- Lint: PASS.
- Unit tests: PASS.
- E2E tests: PASS.
- Scope compliance: PASS.
- Affario spelling: PASS.

## B. Implemented Endpoints

- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /auth/me`

Behavior:

- Access tokens are signed JWTs.
- Refresh tokens are signed JWTs using `JWT_REFRESH_SECRET`; they include the
  session id and are stored only as hashes in `user_sessions`.
- Refresh rotates the session and revokes the old refresh token.
- Logout revokes the current session.
- `/auth/me` returns a safe user object with role and permissions.
- Password hashes and refresh token hashes are never returned.

## C. Roles And Permissions Status

Seeded supported roles:

- `super_admin`
- `admin`
- `merchant_owner`
- `merchant_staff`
- `user`
- `operations_manager`
- `content_reviewer`
- `sales_agent`
- `support_agent`
- `marketing_manager`
- `analyst_viewer`

Seeded permissions:

- `manage_admin_users`
- `review_deals`
- `manage_stores`
- `manage_store_requests`
- `manage_reports`
- `manage_campaigns`
- `manage_placements`
- `manage_taxonomy`
- `view_analytics`
- `view_audit_logs`

RBAC implementation:

- `@Public()`
- `@CurrentUser()`
- `@Roles()`
- `@Permissions()`
- `AuthGuard`
- `RolesGuard`
- `PermissionsGuard`
- `OwnershipGuard` placeholder

Admin audit logs are protected by role and `view_audit_logs` permission.
Non-admin RBAC denial was verified with seeded merchant accounts.

## D. Ownership Rules Implemented

Implemented foundation:

- Admin and super admin principals are loaded from `admin_users`.
- Merchant principals are loaded from `merchant_users`.
- Normal users are represented as a `user` principal type for future OTP work.
- Merchant users receive merchant roles and cannot access admin audit logs.
- Admin endpoints can require admin roles and permissions.
- Suspended admin and merchant users cannot log in or continue sensitive access.

Known gap:

- Full merchant store/deal ownership policies are not implemented yet. The
  reusable ownership guard placeholder exists for Sprint 4.2+ domain workflows.

## E. Audit And Abuse Protection

Audit events recorded:

- `login_success`
- `login_failed`
- `logout`
- `refresh_token_rotated`

Basic abuse protection:

- Tracks repeated failed login attempts in memory.
- Adds a temporary lockout after repeated failures.
- Tracks suspicious refresh token usage.
- Blocks disabled/suspended user access attempts.

Known gap:

- Abuse counters are in-memory for this foundation sprint. Persistent throttling
  can be added later if needed.

## F. Tests Run And Results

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
- Prisma migrate dev: PASS. The schema was already in sync. Prisma printed a
  Windows DLL rename warning during the post-migrate generate step, but the
  standalone `npx prisma generate` command passed.
- Prisma db seed: PASS.
- Build: PASS.
- Lint: PASS.
- Unit tests: PASS, 4 suites, 7 tests.
- E2E tests: PASS, 1 suite, 5 tests.

E2E coverage includes:

- Successful login.
- Invalid login.
- Suspended user cannot login.
- Refresh token rotation.
- Invalid refresh token rejection.
- Reused refresh token rejection after rotation.
- Logout invalidates the session.
- Reusing the active refresh token after logout fails.
- `/auth/me` requires authentication.
- Merchant user cannot access admin audit logs.
- Admin/super admin can access admin audit logs.

## G. Merchant Login Seed Patch

Patch result: PASS.

Seed updates:

- Local development passwords are hashed with the same `scrypt` seed/auth
  password format used by login verification.
- Re-running `npx prisma db seed` resets the password hash for each local
  development login account.
- Merchant owner and merchant staff are linked to the seeded Affario demo
  store through `merchant_user_stores`.

Working local development login credentials:

- SUPER_ADMIN: `superadmin@affario.local` / `AffarioAdmin123!`
- ADMIN: `admin@affario.local` / `AffarioAdmin123!`
- MERCHANT_OWNER: `merchant.owner@affario.local` / `AffarioMerchant123!`
- MERCHANT_STAFF: `merchant.staff@affario.local` / `AffarioMerchant123!`

The `user` role exists, but USER password login is not seeded because User App
phone/OTP auth is future work.

RBAC verification result:

- `GET /admin/audit-logs` without token: PASS, returns 401.
- `GET /admin/audit-logs` with SUPER_ADMIN token: PASS, returns 200.
- `GET /admin/audit-logs` with MERCHANT_OWNER token: PASS, returns 403.
- `GET /admin/audit-logs` with MERCHANT_STAFF token: PASS, returns 403.

Build/lint/test result:

- Build: PASS.
- Lint: PASS.
- Unit tests: PASS.
- E2E tests: PASS.

## H. Refresh Token Patch

Patch result: PASS.

Implemented behavior:

- `POST /auth/refresh` is marked with `@Public()` and does not require an
  access token.
- Refresh tokens are signed with `JWT_REFRESH_SECRET`.
- Refresh token payload includes the `user_sessions` id.
- Refresh validates that the session exists, is not revoked, is not expired,
  matches the principal in the token, and matches the stored refresh-token
  hash.
- A valid refresh revokes the old session and creates a new rotated session.
- Invalid, expired, revoked, or reused refresh tokens return the standard
  `UNAUTHORIZED` error envelope without exposing internal details.

Logout/session invalidation result: PASS.

- `POST /auth/logout` revokes the current authenticated session.
- The refresh token for the logged-out session fails after logout.
- The access token for the logged-out session no longer works for `/auth/me`.

Refresh/RBAC live verification:

- `POST /auth/refresh` with valid refresh token and no Authorization header:
  PASS, returns 201.
- Reusing the old refresh token after rotation: PASS, returns 401.
- Reusing the active refresh token after logout: PASS, returns 401.
- `GET /auth/me` without token: PASS, returns 401.
- `GET /admin/audit-logs` without token: PASS, returns 401.
- `GET /admin/audit-logs` with SUPER_ADMIN token: PASS, returns 200.
- `GET /admin/audit-logs` with MERCHANT_OWNER token: PASS, returns 403.
- `GET /admin/audit-logs` with MERCHANT_STAFF token: PASS, returns 403.

## I. Smoke Verification

Live backend smoke checks:

- `GET /health`: PASS.
- `POST /auth/login`: PASS.
- `GET /auth/me`: PASS.
- `POST /auth/refresh`: PASS.
- `POST /auth/logout`: PASS.
- `GET /admin/audit-logs` with super admin token: PASS.
- `POST /auth/login` with merchant owner credentials: PASS.
- `POST /auth/login` with merchant staff credentials: PASS.

## J. Known Gaps

- User App phone OTP auth remains future work.
- The `user` role exists, but USER password login is not seeded because User
  App OTP auth is future work.
- Full merchant offer/store ownership enforcement remains future work.
- Full admin approval workflows remain future work.
- Persistent/distributed rate limiting remains future work.
- Prisma `package.json#prisma` deprecation warning is non-blocking and should
  be handled as a maintenance patch before Prisma 7.

## K. Scope Compliance

- No Flutter user app files were modified.
- No Merchant Panel UI files were modified.
- No Admin Panel UI files were modified.
- Product spelling remains Affario with double f.
- Backend/database/auth/security/test/docs scope was maintained.

## L. Final Recommendation

ACCEPT Sprint 4.1 and move to Sprint 4.2. Refresh, logout, session
invalidation, RBAC denial, build, lint, unit tests, and E2E tests are verified.
