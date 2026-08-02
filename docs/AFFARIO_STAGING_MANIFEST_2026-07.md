# Affario Staging manifest — July 2026

## Release identity

- Project: Affario
- Branch: `sprint-7.28-full-platform-release-readiness`
- Baseline: `ad3de4c fix(pre-staging): clarify search location context`
- Current Pre-Staging HEAD: `ad3de4c fix(pre-staging): clarify search location context`
- Phase: final release-readiness documentation and governance
- Group 5 status: completed in `0b219ce`
- Design provenance: completed in `aa1365d`
- Status: **PRE-STAGING MANUAL QA CLASSIFICATION; STAGING NOT STARTED**

## Included logical changes

The release-readiness sequence includes E2E fixture isolation; public API
filters and validation; expanded API E2E coverage; public User App browsing and
branding; guarded Showcase workflow/media; Group 5 documentation/governance;
the completed taxonomy/order release fix, and the completed Search Location Context
fix. Components are Backend, User App, Merchant
Panel, Showcase tooling, documentation, and approved media.

## Excluded and deferred

No production deployment/data/database, checkout/payment, fake popularity,
proximity, production media storage/CDN, unapproved design originals, developer
environment files, or secrets are included. Staging is not complete and has not
begun.

## Configuration and database

Use environment-managed values only: `DATABASE_URL`, existing authentication
variables, public API base URL, Flutter API configuration, and Merchant Panel
API configuration. `AFFARIO_ALLOW_SHOWCASE_DATA` and
`AFFARIO_CONFIRM_REMOVE_SHOWCASE` are only for a disposable Showcase database.
This release introduces no new migration or schema change; existing application
migrations still need normal Staging review and application.

## Media classification

- Application branding and User App banner assets: runtime application assets.
- Showcase runtime media: approved local media under `backend/showcase_media`.
- Design references: not runtime inputs.
- Previews/originals: excluded pending an explicit owner decision.

## Recorded verification evidence

- Backend build: PASS; unit tests: PASS (49); E2E: PASS (12).
- Focused release fix: E2E preflight/final cleanup removes only exact
  E2E-owned request-id residue; two consecutive E2E runs passed with zero
  final residue.
- Showcase syntax and local media validation: PASS.
- User App: tests PASS (44); analyzer has zero errors/warnings and two
  pre-existing deprecation infos. Fourteen pre-existing formatting differences
  are documented debt, not changes from this release fix.
- Focused release fix: generated Flutter local cache was removed from tracking.
- Text-corruption scans: recorded PASS; Group 5 reruns the User App scanner.
- Search Location Context focused manual QA: PASS at `ad3de4c`.
- Showcase lifecycle against a disposable database: not executed.

## Staging entry conditions

1. Current `ad3de4c` Pre-Staging fixes accepted; working tree and stable-tag
   decision reviewed.
2. Environment configuration, secrets outside Git, API URL, database backup or
   disposable-environment policy, and existing migrations reviewed.
3. Android/Web artifacts rebuilt from the final commit and owner approval given.
4. Required manual regression rows in `AFFARIO_REGRESSION_MATRIX.md` signed off.

## Rollback and recovery

Use the approved Git commit/tag as the release reference. Apply database rollback
only through the established migration procedure; never use Showcase removal as
production rollback. Revert configuration through environment management and
restore media only within the deployed asset scope.

Known limitations: disposable Showcase lifecycle verification, pilot device QA,
future production media upload, real proximity, and a full-platform security
audit remain outstanding.
