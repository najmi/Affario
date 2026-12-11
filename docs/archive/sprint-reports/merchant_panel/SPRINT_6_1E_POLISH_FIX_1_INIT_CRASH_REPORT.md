# Sprint 6.1E-Polish-Fix-1 — Dashboard offerGroups Initialization Crash

## Overall Status

PASS pending manual browser verification.

This focused patch fixes the dashboard runtime crash:

`Cannot access 'offerGroups' before initialization`

## Files Changed

- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1E_POLISH_FIX_1_INIT_CRASH_REPORT.md`

## Root Cause

`offerGroups` was referenced inside a `useEffect` before the `const offerGroups = useMemo(...)` declaration was reached during component initialization.

Because `offerGroups` is a `const`, this triggered a JavaScript temporal dead zone runtime error before the dashboard could render.

## Initialization Order Fix

The dashboard now calculates values in this order:

1. `offerCounts`
2. `visibleOffers`
3. `offerGroups`
4. `branchNames`
5. `useEffect` that calls `defaultOpenStateForGroups(activeFilter, offerGroups)`

This ensures the default group open-state logic references `offerGroups` only after it has been initialized.

## Default Group Open-State Behavior

The previous intended behavior is preserved:

- `كل العروض` opens draft/rejected groups by default when they have offers.
- if draft/rejected are empty, the first non-empty group opens.
- specific filters show only the matching group and open it by default.
- users can still open and close groups manually.

## Preserved Behavior

- rich offer cards preserved
- compact mobile card CSS preserved
- dashboard filters preserved
- owner edit/submit rules preserved
- staff read-only behavior preserved
- pending review lock behavior preserved

## Commands Run

No build, lint, tests, dev server, browser verification, backend command, Prisma command, or destructive command was run.

Only scoped read-only inspection commands were run to locate and confirm the initialization order. Manual verification left to user.

## Scope Compliance

Confirmed not modified:

- `backend`
- `apps/user_app`
- `apps/admin_panel`
- database schema/migrations

No destructive command was used.

## Manual Verification

Manual checks:

- Dashboard opens without runtime crash.
- No `Cannot access 'offerGroups' before initialization` error.
- Groups render.
- Groups open/close.
- Default open state works.
- Filters still work.
- Rich cards still render.
- Mobile compact layout remains.
