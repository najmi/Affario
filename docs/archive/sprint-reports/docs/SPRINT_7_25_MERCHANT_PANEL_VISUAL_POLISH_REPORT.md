# Sprint 7.25 - Merchant Panel Visual Polish Report

## Overall Status

ACCEPT WITH MANUAL QA PENDING

The Merchant Panel production build and text-corruption scan pass. This is a UI-only
polish patch; manual desktop and mobile visual QA is still required before merge.

## Branch And Baseline

- Intended working branch: `sprint-7.24-fix3-hotfix7-merchant-visual-polish`
- Stable baseline: `affario-stable-pre-merchant-visual-polish-2026-07-11`
- Git metadata was not used to create, move, merge, or tag anything in this sprint.

## Files Changed

- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/store-profile/page.tsx`
- `apps/merchant_panel/src/components/MerchantLayout.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/docs/SPRINT_7_25_MERCHANT_PANEL_VISUAL_POLISH_REPORT.md`

## UI/UX-Only Confirmation

- No backend, API contract, authentication, session, permission, validation,
  lifecycle, sorting, filter, count, or database behavior was changed.
- No dependencies, migrations, environment configuration, images, or routes were added.
- Existing event handlers and API calls are unchanged.
- The only JSX behavior-related addition is `aria-current="page"` for the existing
  active sidebar route.

## Sidebar And Page Hierarchy

- Kept the existing dashboard, store-profile, and logout navigation only.
- Added a compact active-route treatment and visible keyboard focus outlines.
- Reduced sidebar and page-header spacing while preserving the RTL structure.
- Retained the existing add-offer action and its route/behavior.

## Filters, Sorting, And Groups

- Preserved one existing status-filter row, its labels, counts, order, and behavior.
- Added status-aware selected-state colors without relying on color alone; labels and
  counts remain visible.
- Preserved the existing sort control and values, while making it more compact.
- Preserved collapsible group logic, default open state, counts, grouping, and chevrons.
- On mobile, status filters now remain a right-to-left horizontal scroller instead of
  becoming a cramped vertical button stack.

## Offer Cards And Actions

- Reduced offer-card visual weight through smaller fixed image/placeholder sizing,
  tighter content spacing, compact group padding, and a separate action divider.
- Preserved the one-real-image-or-one-`without image` placeholder rendering logic.
- Did not move images into the action area or change upload/copy behavior.
- Preserved all existing status-based actions, disabled/loading states, confirmation
  feedback, draft readiness, pending read-only state, rejection notice, and expired
  copy-as-new behavior.

## Store And Branch Readability

- Kept store summary fields and branch data unchanged.
- Dashboard branch summaries now use up to three compact columns on wider desktop
  layouts; branch management uses two columns.
- Both collapse to one column below the existing responsive breakpoint.
- Existing city/area, activation, ordering, inline editing, and LTR phone/WhatsApp
  behavior remain unchanged.

## Accessibility And Responsive Behavior

- Added visible focus styling for buttons, links, and form controls.
- Kept semantic buttons and links intact.
- Kept the existing mobile sidebar behavior and made filter scrolling contain its own
  horizontal motion. No desktop fixed-width card layout was introduced.

## Regression Checklist

Code review confirms the patch preserves the existing implementation for:

- Merchant login, session handling, logout confirmation, and 401 handling.
- Offer loading, filtering, sorting, grouping, actions, feedback, and lifecycle rules.
- Branch loading, edit, activate/deactivate, ordering, and validation.
- Arabic RTL layout and existing text strings.

Manual QA must still validate these flows against live data before merge.

## Commands Run

- `npm.cmd run build` in `apps/merchant_panel`: PASS
- `node scripts/check-panel-text-corruption.js`: PASS

No panel test script is defined in `apps/merchant_panel/package.json`.

## Known Limitations

- Visual behavior requires manual desktop and narrow-mobile review with real merchant
  data; no browser session was run in this patch.
- No post-polish tag was created. It must only be created after explicit acceptance
  and merge.

## Manual QA

1. Start the backend and Merchant Panel using the established local commands.
2. Verify the sidebar contains only the existing real routes and clearly marks the
   active route.
3. Verify the dashboard title/action area is compact and the add-offer action works.
4. Check that only one RTL status-filter row appears, with horizontal scroll on a
   narrow viewport.
5. Exercise sorting, each filter, and group open/close behavior.
6. Verify draft, pending, rejected, scheduled, active, and expired cards retain their
   existing allowed actions and show one image or one no-image placeholder.
7. Verify dashboard branch cards use three/two/one columns appropriately and the
   store-profile branch cards use two/one columns without horizontal page overflow.
8. Verify logout confirmation, inline branch editing, activation controls, Arabic
   text, focus states, and RTL layout.

## Final Recommendation

Do not merge automatically. Complete the manual QA checklist, then request explicit
approval before merging or creating the post-polish stable tag.
