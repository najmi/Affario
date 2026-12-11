# Sprint 7.25 Fix 1 - Mobile Overflow, Offer Card Spacing, and Status Colors

## Overall Status

ACCEPT WITH FINAL MANUAL QA PENDING

The Merchant Panel builds successfully, the text-corruption scan passes, and local
responsive inspection confirms that full-page horizontal overflow is removed at the
tested viewport widths. No merge or tag was created.

## Files Changed

- `apps/merchant_panel/src/app/globals.css`
- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `docs/archive/sprint-reports/docs/SPRINT_7_25_FIX1_MOBILE_OVERFLOW_STATUS_COLORS_REPORT.md`

## Horizontal Overflow Root Cause And Fix

The mobile navigation and status-filter rows contain intrinsically wide, non-wrapping
content. Without explicit grid/flex width constraints, that intrinsic width could
propagate from child rows through the layout to the page.

The fix applies width constraints at the actual layout boundaries:

- `merchant-shell`, sidebar, main panel, toolbar, filter row, offer content, and
  metadata chips now use safe `min-width: 0` and/or `max-width: 100%` constraints.
- The mobile layout explicitly keeps the shell, sidebar, and main panel at available
  width.
- The status row remains an intentional internal horizontal scroller with non-wrapping
  filter buttons.
- `html` and `body` use `overflow-x: clip` only as final containment after the child
  width constraints, not as the sole overflow fix.

Local browser measurements after the patch:

| Viewport | Document width | Result |
| --- | --- | --- |
| 390 px | 375 px | PASS |
| 430 px | 415 px | PASS |
| 768 px | 753 px | PASS |
| 1280 px | 1265 px | PASS |

The 390 px store-profile check also passed: the branch-management list remained
within its 309 px content width.

## Offer Card Spacing

The thumbnail used minimum heights, which allowed its grid track to appear stretched
beside taller offer content. The thumbnail is now a fixed compact box, top-aligned
inside an `align-items: start` offer grid. Images use the same fixed box rather than
reintroducing a minimum height.

This removes empty thumbnail-column space while preserving title, discount, metadata,
readiness/review/rejection messaging, and the separately divided action area.

Each card still renders exactly one existing image or one existing `without image`
placeholder. No images were duplicated, invented, or moved into the action area.

## Status Color System

Status filter labels, borders, count badges, selected backgrounds, and matching group
headers use one shared color family:

| Status | Color family |
| --- | --- |
| All | Blue |
| Draft | Muted amber/gold |
| Pending review | Blue/slate |
| Rejected | Red |
| Scheduled | Purple |
| Active | Green |
| Expired | Orange/amber |

Unselected filters have status-colored text and a light matching border, while their
background stays light. Selected filters use their status background with white text
and a readable light count badge. Group headers use the matching status title color,
inline-start accent, chevron family, and count badge; helper copy remains neutral.

A live rejected-state check confirmed:

- Filter background: `rgb(225, 29, 72)`
- Filter text: white
- Group accent, title, and count badge: red family

## Functionality Preservation

No API calls, routes, event handlers, filter keys/order/counts, group logic, sorting,
actions, lifecycle transitions, validation, permissions, sessions, images, or branch
behavior changed. The JSX addition only separates an existing filter count into a
visual count badge and adds status-group CSS classes; it does not alter data or click
handling.

## Verification

- `npm.cmd run build` in `apps/merchant_panel`: PASS
- `node scripts/check-panel-text-corruption.js`: PASS
- Local browser responsive inspection: PASS at 390 x 844, 430 x 932, 768 px, and
  1280 px widths.
- Local browser status-color inspection: PASS for selected rejected filter and group.

## Manual QA Results And Remaining Checks

Automated local browser checks passed for page-width containment, independently
scrolling filters, fixed thumbnail sizing, mobile branch-list width, and rejected
status styling. Complete the remaining visual walkthrough with representative offers
for every status before approval:

1. Confirm each status filter's unselected and selected appearance.
2. Confirm every group opens/closes and retains the existing count.
3. Confirm draft, pending, rejected, scheduled, active, and expired cards retain
   their existing actions and one-image-or-one-placeholder behavior.
4. Confirm mobile tap targets and desktop layout with live merchant data.

## Known Limitations

- This patch intentionally does not add a status color for the internal `other` group;
  it retains the existing neutral/blue fallback because it is not a public lifecycle
  filter.
- No code was committed, merged, or tagged.

## Final Recommendation

Do not merge automatically. The technical checks pass; complete the final manual visual
QA checklist, then request explicit approval before merge or post-polish tagging.
