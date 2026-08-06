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
- Baseline: `ad3de4c fix(pre-staging): clarify search location context`
- Latest logical commits:
  - `ad3de4c fix(pre-staging): clarify search location context`
  - `d7d70a4 fix(pre-staging): reconcile category taxonomy and ordering`
  - `aa1365d docs(design): add showcase media provenance records`
  - `0b219ce docs: finalize release readiness and UX governance`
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
mobile-density polish, store logo/cover upload, and offer-image upload are
present. Staff remains read-only where the UI and API enforce it. Branch removal
is non-destructive (deactivate/reactivate), not physical deletion.

### Sprint 7.30 — Merchant Media Pipeline

The merchant-owner media workflow now requires an explicit crop confirmation
before the selected source image is uploaded and processed. Logo editing uses a
1:1 crop with circular preview; cover editing uses a 2:1 crop. Both support pan,
zoom, reset, confirm, and cancel. Cancel leaves the currently assigned media
unchanged.

The Backend produces optimized WebP variants atomically:

- logo main: 512x512
- logo thumbnail: 128x128
- cover main: 1200x600
- cover card: 600x300

The existing store assignment changes only after all required variants are
generated and persisted. Processing or persistence failures clean newly
generated files and preserve the prior assignment. Existing `logoImageUrl` and
`coverImageUrl` remain backward compatible; optional `logoThumbnailUrl` and
`coverCardImageUrl` are used where available.

Media mutation remains restricted to `merchant_owner`; `merchant_staff` remains
read-only. Compact User App contexts prefer the logo thumbnail and fall back to
the main logo and then the existing initial-based placeholder. Store cards show
a short cover strip only when a card-cover variant exists.

E2E media writes use a dedicated temporary media root through the optional
`MEDIA_UPLOAD_ROOT` setting. Normal development and production continue to
default to `process.cwd()/uploads`. Automated baseline verification has passed,
but focused Sprint 7.30 tests and final manual Chrome and Android QA remain
required before Sprint acceptance.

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
- Focused release fix: stale E2E-owned audit logs are removed by the exact
  E2E request-id prefix during preflight and final cleanup. Two consecutive
  E2E runs passed (12 each) with zero final residue.
- Focused release fix: 1,129 generated Flutter cache files were removed from
  tracking. User App tests passed (44); analyzer has zero errors/warnings and
  two pre-existing deprecation infos. Fourteen pre-existing source formatting
  differences remain documented as format debt.

## Decisions and next step

Release blockers: owner approval and Staging environment/configuration review.
Owner decisions: disposable Showcase lifecycle validation, stable-tag decision,
and post-polish device QA. Search Location Context is implemented and its focused
manual QA passed: Search visibly identifies the persisted city/area, static
suggestions are explicitly general ideas, and no-results copy identifies the
selected area or city when both result tabs are empty. Future work: production
media storage/CDN, Smart Product Search evidence hierarchy, proximity after real
permission/location support, and a full-platform security audit.

The focused taxonomy/order release fix is complete at `d7d70a4`; the focused
Search Location Context fix is complete at `ad3de4c`. The Showcase lifecycle
remains unexecuted without a disposable Showcase database. Staging has not begun;
the next stable-tag decision remains pending.
