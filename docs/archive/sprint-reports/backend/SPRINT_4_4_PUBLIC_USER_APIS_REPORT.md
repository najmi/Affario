# Sprint 4.4 Public User APIs Report

## A. Overall Status

Status: PASS WITH MINOR GAPS.

Affario now has PostgreSQL-backed public home, offer, store, search, filter,
pagination, and detail APIs. All offer surfaces use the Sprint 4.3 publishing
rule and expose only public-safe fields.

## B. Files Changed

Backend source:

- `src/app.module.ts`
- `src/categories/categories.module.ts`
- `src/offers/offer-publishing.service.ts`
- `src/public-api/dto/public-query.dto.ts`
- `src/public-api/public-api.controller.ts`
- `src/public-api/public-api.module.ts`
- `src/public-api/public-api.service.ts`

Database and seed:

- `prisma/seed.ts`

Tests and documentation:

- `tests/e2e/app.e2e-spec.ts`
- `README.md`
- `SPRINT_4_4_PUBLIC_USER_APIS_REPORT.md`

## C. Endpoints Implemented

- `GET /public/home`
- `GET /public/offers`
- `GET /public/offers/:id`
- `GET /public/stores`
- `GET /public/stores/:id`

Existing public taxonomy endpoints remain working:

- `GET /categories`
- `GET /categories/:id/subcategories`

All endpoints return the standard success/error envelope with `requestId`.

## D. Publishing Rule

Every public offer query requires:

- status `active`
- `startDate <= today`
- `endDate >= today`
- active store
- active category
- active branch for branch-scoped offers

`OfferPublishingService.publishableWhere()` is shared by public lists,
details, home sections, store offer counts, and store details.

The expiry helper marks past-end-date pending, active, and paused offers as
`expired` before public reads. Non-publishable detail requests return 404.

## E. Search, Filters, And Pagination

Offer filters:

- keyword search
- category
- store
- city
- area
- branch
- page and limit
- latest, ending-soon, and popular sorting

Keyword search uses PostgreSQL-backed case-insensitive matching across offer
title/description, store name, and category name/slug.

Store filters:

- keyword search
- category
- city
- area
- page and limit

Pagination starts at page 1 and limits results to at most 100.

## F. Public Home Result

Result: PASS.

Home returns:

- featured publishable offers
- latest publishable offers
- active categories
- active stores with publishable offers
- optional city context
- `hero: null` placeholder

No personalization or user authentication is required.

## G. Public Offers Result

Result: PASS.

- Lists only publishable offers.
- Supports approved filters and sorting.
- Detail returns only publishable offers.
- Draft, pending-review, rejected, paused, expired, future, inactive-store,
  and inactive-branch offers are excluded.
- Detail includes safe store, branch, category, discount, date, share URL, and
  deep-link placeholder fields.

## H. Public Stores Result

Result: PASS.

- List returns active stores only.
- Active offer count uses the publishing predicate.
- Detail returns public store fields, active branches, and publishable offers.
- Inactive store detail returns 404.
- Merchant user records are never loaded or exposed.

## I. Security And Field Visibility

- Public routes use `@Public()` and require no token.
- `passwordHash` is not exposed.
- `refreshTokenHash` is not exposed.
- `internalReviewNote` is not exposed.
- `merchantVisibleReviewNote` is not exposed.
- `reviewedByAdminUserId` is not exposed.
- `auditLogs` are not exposed.
- `merchantUserStores` are not exposed.
- `userSessions` are not exposed.
- `permissions` are not exposed.
- Merchant user records are not returned.
- Invalid UUIDs and excessive limits return standardized validation errors.
- Non-publishable offer statuses are hidden behind 404.

## J. Seed Data

Verified fixtures include:

- active in-window featured offer
- future active offer
- expired offer
- pending-review offer
- rejected offer
- paused offer
- active store
- inactive store
- active branch
- inactive branch
- active categories and subcategories

## K. Verification Results

- `GET /public/home` without auth: PASS.
- `GET /public/offers` without auth: PASS.
- `GET /public/stores` without auth: PASS.
- `GET /public/offers/:id` for a publishable active offer: PASS.
- `GET /public/stores/:id`: PASS.
- Sensitive-field exposure check: PASS.
- Direct public access to a draft offer returned 404: PASS.
- Public endpoints do not require auth: PASS.
- Prisma generate: PASS.
- Prisma migrate dev: PASS, schema already synchronized.
- Prisma db seed: PASS.
- Build: PASS.
- Lint: PASS.
- Unit tests: PASS, 4 suites and 7 tests.
- E2E tests: PASS, 1 suite and 10 tests.
- Scope compliance: PASS.
- Affario spelling: PASS.

Sprint 4.1 auth/RBAC, Sprint 4.2 merchant ownership, and Sprint 4.3 admin review
regressions remain passing.

## L. Smoke Check Results

Live compiled-backend verification:

- `GET /health`: 200.
- Swagger public home route registered: PASS.
- Swagger public offers route registered: PASS.
- Swagger public stores route registered: PASS.
- Anonymous public home: 200.
- Anonymous filtered public offers: 200.
- Publishable offer detail: 200.
- Active stores list: 200.
- Active store detail: 200.
- Excessive limit: 400.
- Draft offer detail: 404.
- Internal protected fields absent: PASS.
- Corrected second seeded store Arabic name returned as
  `متجر Affario الثاني`: PASS.

## M. Scope Compliance

- No Flutter user app files modified.
- No Merchant Panel UI files modified.
- No Admin Panel UI files modified.
- Product spelling remains Affario with double f.

## N. Known Gaps

- Deal `subcategoryId` remains unpersisted because the approved schema has no
  `subcategory_id`; public subcategory filtering returns validation error.
- Latitude/longitude distance ranking is deferred. Coordinate inputs are
  validated, while city/area filters are implemented.
- Home banner/hero content remains `null` until placement media is connected.
- Advanced search ranking, typo tolerance, and Elasticsearch are deferred.
- View analytics are not incremented by public reads.
- Scheduled background expiry remains future work.
- Prisma `package.json#prisma` deprecation warning remains non-blocking and
  should be handled before Prisma 7.

Resolved local data issue:

- The mojibake second-store seed value was replaced with
  `متجر Affario الثاني`.
- Prisma seed rerun: PASS.
- `GET /public/stores` encoding verification: PASS.

## O. Final Recommendation

ACCEPT Sprint 4.4 and proceed to the next approved backend sprint.
