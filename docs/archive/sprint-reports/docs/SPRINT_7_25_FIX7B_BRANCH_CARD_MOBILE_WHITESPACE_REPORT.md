# Sprint 7.25 Fix 7B - Branch Card Mobile Whitespace Compression

## Overall Status

PASS - the scoped CSS correction builds successfully and the panel text-corruption scan passes. Responsive visual confirmation remains for manual Chrome QA.

## Files Changed

- `apps/merchant_panel/src/app/globals.css`

This was a CSS-only correction. No JSX, backend, API, database, User App, Admin Panel, package, or lockfile changes were made.

## Root Cause

At desktop widths, `.branch-card-content` uses `flex: 1 1 220px` so its `220px` flex basis acts as a useful minimum width next to the action area.

At `max-width: 900px`, `.branch-card` switches to `flex-direction: column`, but `.branch-card-content` retained that same flex declaration. The `220px` basis then applies to the vertical main axis, creating an artificial minimum-height block and the large whitespace visible between branch details and actions.

## Selectors Changed

Within the existing `@media (max-width: 900px)` responsive block:

- `.branch-card`
- `.branch-card-content`

## Fix Applied

- `.branch-card-content` now uses `flex: 0 1 auto` after the branch card becomes vertical, so its height follows the natural content height instead of a 220px desktop flex basis.
- `.branch-card` explicitly uses `height: auto`, `min-height: 0`, `align-content: start`, and `justify-content: flex-start` at this responsive breakpoint.
- The existing narrow-mobile action-row improvements remain intact: buttons are readable, tappable, and can wrap rather than forcing horizontal overflow.

## Offer Card Preservation

Offer-card and image CSS were not changed in this fix. The earlier mobile offer layout, thumbnail dimensions, and `object-fit: contain` rendering remain untouched.

## Verification

| Check | Result |
| --- | --- |
| `apps/merchant_panel: npm.cmd run build` | PASS |
| `node scripts/check-panel-text-corruption.js` | PASS |
| Chrome QA at 390px | Pending manual verification |
| Chrome QA at 430px | Pending manual verification |
| Chrome QA at 768px | Pending manual verification; natural-height correction also applies |
| Desktop QA | Pending manual verification; desktop flex layout is unchanged |

## Manual QA Checklist

1. At 390px and 430px, verify a branch card with no contact number has no large blank block beneath its details.
2. Verify the active/inactive badge, edit button, and deactivate/reactivate button remain readable and tappable.
3. Confirm action controls wrap naturally rather than creating page-level horizontal overflow.
4. At 768px, verify branch card detail content is compact and actions remain usable.
5. At desktop width, verify branch content still sits alongside the action area as before.
6. Confirm offer cards, image clarity, filter counts, status badges, sorting, and discount display remain unchanged.

## Known Limitations

No browser session was started. Manual responsive checks are still required before visual acceptance.

## Final Recommendation

Complete the focused manual QA at 390px, 430px, 768px, and desktop. If branch cards show natural-height content without a large empty block, accept Sprint 7.25 Fix 7B.

## Scope Compliance

- No backend, API, database, migration, User App, or Admin Panel changes.
- No offer-card, image, sorting, discount, lifecycle, auth/session, or branch behavior changes.
- No packages added and no commits, merges, tags, or pushes created.
- Product spelling remains Affario.
