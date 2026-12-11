# Sprint 7.25 Fix 7 - Conservative Mobile Card Density Cleanup

## Overall Status

PASS - build and text-corruption verification pass. Responsive visual confirmation remains for manual Chrome QA.

## Files Changed

- `apps/merchant_panel/src/app/globals.css`

This was a CSS-only patch. No JSX, backend, API, schema, package, User App, or Admin Panel files were changed.

## Pre-Edit CSS Diagnosis

1. On narrow screens, `.rich-offer-card` continued to use a two-column grid (`96px minmax(0, 1fr)`). When the offer content was taller than the fixed thumbnail, the card showed an empty area beneath the thumbnail column and constrained the content width.
2. Branch cards inherited the broad `@media (max-width: 900px)` rule that stacked every `.actions-row` vertically and made action buttons full-width. Together with the card gap and padding, this created excessive vertical space for otherwise short branch records.
3. The correction is isolated to the existing `@media (max-width: 520px)` block, so desktop and tablet layouts are unchanged.
4. Image rendering is unchanged: thumbnail dimensions stay `96px x 96px` on narrow mobile and `.offer-thumb img` keeps `object-fit: contain`.
5. Filter badges, status badges, sorting, discount display, and branch behavior are unrelated to these layout-only selectors and were not modified.

## Offer Card Fix

- At widths up to 520px, `.rich-offer-card` now uses a single grid column.
- The thumbnail remains a compact, top-aligned `96px x 96px` preview; the offer content follows at full available width.
- This removes the long empty side-column area under the image and prevents the content area from being unnecessarily narrow.

## Branch Card Fix

- At widths up to 520px, branch card padding and gaps are reduced conservatively.
- Branch content spacing is tightened while retaining the name, address, contact state, badge, and actions.
- Branch action rows override the generic mobile vertical/full-width stack and use a compact, wrapping row. Buttons retain their existing minimum tap height and can wrap instead of causing horizontal overflow.

## Image Clarity and Regression Protection

- `object-fit: contain` remains unchanged; no cropping or blur-prone `cover` behavior was introduced.
- Image source, dimensions outside the mobile breakpoint, filters, status colors, sorting, discount display, lifecycle behavior, and API calls were untouched.
- The patch does not add horizontal widths. The narrow-screen offer card uses a single `1fr` column, while branch actions remain flex-wrapping.

## Verification

| Check | Result |
| --- | --- |
| `apps/merchant_panel: npm.cmd run build` | PASS |
| `node scripts/check-panel-text-corruption.js` | PASS |
| Chrome responsive QA at 390px | Pending manual verification |
| Chrome responsive QA at 430px | Pending manual verification |
| Chrome responsive QA at 768px | Pending manual verification; CSS unchanged at this width |
| Desktop QA | Pending manual verification; CSS unchanged at this width |

## Manual QA Checklist

1. At 390px and 430px, confirm offer images remain clear and there is no large empty column below them.
2. Confirm offer content, readiness panels, and action buttons use the full mobile card width without horizontal page overflow.
3. Confirm store-profile branch cards are visibly shorter while active status and edit/deactivate/reactivate controls remain readable and tappable.
4. At 768px and desktop width, confirm existing offer and branch card layouts remain unchanged.
5. Confirm filter count badges, status badges, discount text, and offer sorting remain as before.

## Known Limitations

No browser session was started for this conservative CSS patch. The responsive visual checks above should be completed manually before acceptance.

## Final Recommendation

Run the focused manual responsive QA. If the cards render as described at 390px, 430px, 768px, and desktop widths, accept Sprint 7.25 Fix 7.

## Scope Compliance

- No backend, API, database, migration, package, User App, or Admin Panel changes.
- No sorting, discount, lifecycle, auth/session, or branch-action logic changes.
- No commits, merges, tags, or pushes created.
- Product spelling remains Affario.
