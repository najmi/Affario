# Affario current working context

## Identity and architecture

Affario is a Libya-focused, Tripoli-first deals-discovery platform. It is
Arabic-first and RTL, supports guest public browsing, and is not an e-commerce
checkout platform.

The system consists of a Flutter User App, a Next.js Merchant Panel, a NestJS
Backend, PostgreSQL with Prisma, public APIs, role-aware authentication, and
local-only Showcase tooling.

## Release-readiness baseline

- Branch: `sprint-7.28-full-platform-release-readiness`
- Baseline: `cdf5574`
- Latest logical commits:
  - `cdf5574 feat(showcase): implement guarded demo workflow and media`
  - `e037c38 feat(user-app): complete public browsing experience and branding`
  - `f262213 test: expand public API e2e coverage`
  - `1bdbe08 feat: enhance public API filters and validation`
  - `e43b61c test: isolate e2e fixtures and guard showcase databases`

## Implemented scope

### User App

Public Home, Offers, Stores, unified Arabic search (normalization, aliases, and
percentage intent), city/area selection, truthful filters, pagination, stale
response protection, favorites, offer/store details, sharing, Suggest Store,
OTP screens, stable primary navigation, scroll-to-top, empty/loading/error/retry
states, educational banners, and Affario launcher/web branding are implemented.

Guest discovery remains public. Login is requested only for protected actions.
No claim is made that proximity, personalization, production authentication, or
unimplemented recommendations are complete. Popular ordering uses persisted
signals where available; it is not personalization.

### Merchant Panel

Login, dashboard, store profile, branch management, offer listing and sorting,
draft creation/editing, submit-for-review, owner/staff roles, status feedback,
and mobile-density polish are present. Staff remains read-only where the UI and
API enforce it. Image-upload UI is deferred. Branch removal is non-destructive
(deactivate/reactivate), not physical deletion.

### Backend and Showcase

Public filters/validation, role/auth context, OTP isolation, deterministic E2E
fixtures, and public endpoint coverage are implemented. The current grouped
release adds no schema or migration.

The canonical Showcase workflow is:

- `backend/scripts/showcase/showcase-database-safety.mjs`
- `backend/scripts/showcase/showcase-data.mjs`
- `backend/scripts/showcase/load-showcase.mjs`
- `backend/scripts/showcase/verify-showcase.mjs`
- `backend/scripts/showcase/remove-showcase.mjs`
- `backend/scripts/showcase/prepare-showcase-media.py`
- `backend/scripts/showcase/README.md`

It validates local media, uses a deterministic ownership contract, requires
`DATABASE_URL` plus `AFFARIO_ALLOW_SHOWCASE_DATA=true`, defaults removal to a
dry run, and requires `AFFARIO_CONFIRM_REMOVE_SHOWCASE=true` to delete only
Showcase-owned records. No disposable Showcase database was configured, so its
load/verify/remove lifecycle has not run.

## Latest recorded verification

These are recorded results, not a live Staging deployment:

- Group 3: User App analyze/test/build checks passed in the recorded closure.
- Group 4: Backend build passed; unit tests passed (49); E2E passed (12).
- Group 4: Showcase Node syntax, Python syntax, and local media validation
  passed. The text-corruption maintenance checks passed in their recorded runs.

## Decisions and next step

Release blockers: owner approval and Staging environment/configuration review.
Owner decisions: disposable Showcase lifecycle validation, stable-tag decision,
and post-polish device QA. Future work: production media upload, smarter search
and no-results recovery, proximity after real permission/location support, and
a full-platform security audit.

After Group 5 acceptance: run the final repository audit, review the working
tree, decide the stable tag, then proceed to Staging only with explicit owner
approval. Staging has not begun.
