# Sprint 7.25 Fix 6 - E2E Test Isolation and Seed Stability

## Overall Status

PASS. The complete backend E2E suite is deterministic in the previously failing public-home and OTP rate-limit paths.

## Files Changed

- `backend/tests/e2e/app.e2e-spec.ts`
- `docs/AFFARIO_CURRENT_WORKING_CONTEXT.md`
- `docs/archive/sprint-reports/docs/SPRINT_7_25_FIX6_E2E_TEST_ISOLATION_REPORT.md`

This was test-isolation only. No production source, schema, migration, dependency, UI, or package changes were made.

## Initial Git State and Preservation

The work started on `sprint-7.24-fix3-hotfix7-merchant-visual-polish` with an existing modified `backend/tests/e2e/app.e2e-spec.ts` and untracked Fix 6 report. Those uncommitted Fix 6 changes were inspected and preserved; they were neither discarded, reset, overwritten, nor recreated. The required working-context document was then created.

## Pre-Edit Diagnosis

### Public-Home Failure

The public-home E2E test asserted against fixed seed IDs but did not create or verify the required category, subcategory, location, store, branch, and deal records. Its expected offer could be absent from a local database or fall outside the feed's limited featured/latest ordering when other locally created records existed.

### OTP Failure

The OTP test attempted five immediate requests for the same phone. This conflicts with the real policy in two ways:

- persisted OTP challenges enforce a resend cooldown;
- `AbuseProtectionService` permits three requests per phone per hour before returning `429`.

The test also used a timestamp-derived phone suffix, which could collide with records left by an earlier local run.

## Isolation Fixes

### Public Fixture

The E2E setup now upserts the complete public fixture it needs:

- active category, city, and area;
- active subcategory for the taxonomy endpoint;
- active public store and active branch;
- inactive comparison store and branch;
- one featured, active, in-window offer;
- draft, pending-review, rejected, future, expired, paused, inactive-branch, and inactive-store comparison offers.

The eligible featured offer receives a deterministic high share count and current fixture creation time so it is included in the public home featured and latest limited result sets. The assertions remain unchanged: the test still proves eligible content appears and non-publishable content does not.

### OTP Rate Limit

- E2E phone suffixes now use UUID-derived digits to avoid persisted-record collisions.
- The test makes the real permitted three requests for an isolated phone.
- After each successful request it backdates only that test phone's database challenge record, preventing the database resend cooldown from masking the in-memory per-phone rate-limit check.
- The fourth request still receives `429`, proving the production in-memory abuse-protection limit remains active.

## Production Behavior

Production behavior was not changed or weakened. No backend source files were modified. No rate-limit values, cooldowns, OTP verification behavior, public publishing logic, or API assertions were relaxed.

No tests were skipped, removed, or marked TODO. Existing assertions were retained; the fixture setup now fulfills their stated preconditions.

## Regression Coverage

The passing full E2E suite still includes the merchant profile, branch, and offer ownership scenario. That scenario includes the existing regressions for:

- `updatedAt` maintenance and merchant sorting;
- discount-type transitions between fixed amount and price drop.

## Verification

| Command | Result |
| --- | --- |
| `backend: npm.cmd run build` | PASS |
| `backend: npm.cmd run test` | PASS - 4 suites, 7 tests |
| `backend: npm.cmd run test:e2e` | PASS - 1 suite, 12 tests |
| `apps/merchant_panel: npm.cmd run build` | PASS |
| `node scripts/check-panel-text-corruption.js` | PASS |

### Current Verification Results (2026-07-13)

- `backend: npm.cmd run build` — PASS.
- `backend: npm.cmd run test` — PASS: 4 suites, 7 tests.
- `backend: npm.cmd run test:e2e` — PASS: 1 suite, 12 tests, including the public-home, OTP, merchant `updatedAt`, and discount-transition coverage.
- `apps/merchant_panel: npm.cmd run build` — PASS.
- `node scripts/check-panel-text-corruption.js` — PASS.

## Known Limitations

The E2E suite still expects the broader baseline roles and authentication accounts provided by the existing local seed. The public API fixture and OTP records that caused the prior failures are now explicitly owned and isolated by the E2E setup.

## Final Recommendation

Accept Sprint 7.25 Fix 6. The previously state-sensitive full E2E suite now passes without weakening production security or public publishing behavior.

## Scope Compliance

- No Merchant Panel, User App, or Admin Panel changes.
- No production backend source changes.
- No schema, migration, seed, package, or dependency changes.
- No commits, merges, tags, or pushes created.
- Product spelling remains Affario.
