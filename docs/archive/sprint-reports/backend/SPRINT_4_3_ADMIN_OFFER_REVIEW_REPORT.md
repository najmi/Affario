# Sprint 4.3 Admin Offer Review Report

## A. Overall Status

Status: PASS WITH MINOR GAPS.

Sprint 4.3 implements merchant submission, permission-protected admin review,
approval, rejection, pause/resume, expiry handling, audit persistence, and the
future public publishing eligibility helper. The remaining gaps are approved
schema limitations rather than failed acceptance criteria.

## B. Files Changed

Backend source:

- `src/app.module.ts`
- `src/admin/offers/admin-offers.controller.ts`
- `src/admin/offers/admin-offers.module.ts`
- `src/admin/offers/admin-offers.service.ts`
- `src/admin/offers/dto/admin-offer.dto.ts`
- `src/audit-logs/audit-logs.service.ts`
- `src/merchant/merchant-api.controller.ts`
- `src/merchant/merchant-api.module.ts`
- `src/merchant/merchant-api.service.ts`
- `src/offers/offer-publishing.service.ts`
- `src/offers/offers.module.ts`

Database and seed:

- `prisma/seed.ts`

Tests and documentation:

- `tests/e2e/app.e2e-spec.ts`
- `README.md`
- `SPRINT_4_3_ADMIN_OFFER_REVIEW_REPORT.md`

## C. Database And Schema

The actual Prisma model is `Deal`, mapped to PostgreSQL table `deals`.

Existing persisted review fields used:

- `reviewedByAdminUserId`
- `rejectionReason`
- `merchantVisibleReviewNote`
- `internalReviewNote`
- `DealReviewNote.createdAt`

No Prisma schema migration was created. Prisma migration verification confirms
the database is already synchronized.

### Subcategory Persistence

Result: DEFERRED BY APPROVED DATA MODEL.

`DATA_MODEL_DRAFT.md`, `API_REQUIREMENTS.md`, `database/schema_draft.sql`, and
the initial SQL migration do not define `subcategory_id` on deals. Sprint 4.3
therefore keeps validating optional subcategory input against its category but
does not add an unapproved column.

## D. Endpoints Implemented

Merchant:

- `PATCH /merchant/offers/:id/submit`

Admin:

- `GET /admin/offers/review-queue`
- `GET /admin/offers/:id`
- `PATCH /admin/offers/:id/approve`
- `PATCH /admin/offers/:id/reject`
- `PATCH /admin/offers/:id/pause`
- `PATCH /admin/offers/:id/resume`

All endpoints use the standard response or error envelope with `requestId`.

## E. Status Transition Rules

- Merchant: `draft` or `rejected` -> `pending_review`.
- Admin: `pending_review` -> `active`.
- Admin: `pending_review` -> `rejected`.
- Admin: `active` or `pending_review` -> `paused`.
- Admin: unexpired `paused` -> `active`.
- System helper: expired `pending_review`, `active`, or `paused` -> `expired`.
- Merchant direct activation/rejection/expiry is forbidden.
- Pending review offers cannot be edited by merchants.
- Future-dated approved offers use `active`; the publishability helper hides
  them until `startDate`.

Invalid transitions return the standard conflict response.

## F. Merchant Submit Result

Result: PASS.

- Merchant owner can submit an owned draft or rejected offer.
- Merchant staff cannot submit because no approved mutation permission exists.
- Cross-merchant submission returns not found without leaking ownership.
- Already expired offers cannot be submitted.
- Submission records `offer_submitted_for_review`.

## G. Admin Review Queue And Detail

Result: PASS.

- Queue defaults to `pending_review`.
- Supports status, store, category, city, date, page, and limit filters.
- Detail includes safe store, branch, category, reviewer, and review-note data.
- Sensitive merchant user internals are not returned.
- Explicit `submittedAt` is derived from the transition `updatedAt`.

## H. Admin Decisions

- Approve: PASS.
- Reject with required reason: PASS.
- Reject without reason: correctly rejected.
- Pause with required reason: PASS.
- Resume unexpired paused offer: PASS.
- Approve expired offer: correctly rejected and offer marked expired.
- Reviewer ID and rejection reason are persisted where applicable.
- Review time is derived from `deal_review_notes.created_at`.

## I. Publishing And Expiry

The reusable `OfferPublishingService` requires:

- status `active`
- `startDate <= today`
- `endDate >= today`
- active store
- active category
- active branch for branch-scoped offers

The same service provides synchronous expiry updates. A background scheduler is
not introduced in this sprint.

## J. Audit Logging

Verified actions:

- `offer_submitted_for_review`
- `offer_approved`
- `offer_rejected`
- `offer_paused_by_admin`
- `offer_resumed_by_admin`
- `merchant_attempted_forbidden_status_change`

Audit records include actor role, admin user ID for admin actions, entity,
old/new status, reason where applicable, request ID, IP address, and user
agent.

## K. Security And RBAC

- Review routes require an allowed admin role and `review_deals`.
- Seeded `super_admin` and `admin` accounts have `review_deals`.
- Unauthenticated review queue access returns 401.
- Merchant review queue access returns 403.
- Merchant users cannot invoke admin review actions.
- Admin users do not bypass merchant route ownership.
- Sprint 4.1 auth, refresh, logout, and admin audit-log RBAC remain passing.
- Sprint 4.2 branch and offer ownership behavior remains passing.

## L. Verification Results

- Merchant login: PASS.
- `/auth/me` with fresh merchant access token: PASS.
- Merchant offer list: PASS.
- Merchant submit offer for review: PASS.
- Submitted offer status changed to `pending_review`: PASS.
- Merchant access to admin offer review queue: 403 PASS.
- SUPER_ADMIN login: PASS.
- Admin review queue: PASS.
- Admin approve offer: PASS.
- Approved offer status behavior: PASS.
- Audit logs for submit and approve: PASS.
- Prisma generate: PASS.
- Prisma migrate dev: PASS, schema already synchronized.
- Prisma db seed: PASS.
- Build: PASS.
- Lint: PASS.
- Unit tests: PASS, 4 suites and 7 tests.
- E2E tests: PASS, 1 suite and 9 tests.
- Scope compliance: PASS.
- Affario spelling: PASS.

E2E coverage includes submission, ownership denial, staff denial, direct
activation denial, queue RBAC, approval, expiry rejection, rejection reason
validation, pause/resume, publishing eligibility, audit actions, auth
regressions, and Sprint 4.2 ownership regressions.

## M. Smoke Check Results

Live compiled-backend verification:

- `GET /health`: 200.
- Swagger merchant submit route registered: PASS.
- Swagger admin review queue route registered: PASS.
- MERCHANT_OWNER login: PASS.
- `GET /auth/me` with fresh merchant token: 200 PASS.
- `GET /merchant/offers`: 200 PASS.
- Merchant offer creation starts as `draft`: PASS.
- Merchant submission changes status to `pending_review`: PASS.
- Merchant access to admin review queue: 403 PASS.
- SUPER_ADMIN login: PASS.
- Admin review queue: 200 PASS.
- Submitted offer present in queue: PASS.
- Admin offer detail: 200 PASS.
- Admin approval changes status to `active`: PASS.
- `offer_submitted_for_review` audit log recorded: PASS.
- `offer_approved` audit log recorded: PASS.
- Admin pause changes status to `paused`: PASS.
- Admin resume changes status to `active`: PASS.

## N. Scope Compliance

- No Flutter user app files modified.
- No Merchant Panel UI files modified.
- No Admin Panel UI files modified.
- Product spelling remains Affario with double f.

## O. Known Gaps

- Deal subcategory persistence remains deferred until the approved data model
  adds `subcategory_id`.
- Explicit deal `submitted_at` and `reviewed_at` fields are not present in the
  approved schema.
- Automated scheduled expiry remains future work.
- Full public user-app feed remains Sprint 4.4 work.
- Prisma `package.json#prisma` deprecation warning remains non-blocking and
  should be handled before Prisma 7.

## P. Final Recommendation

ACCEPT Sprint 4.3 and move to Sprint 4.4.
