# Sprint 7.25 Fix 3B - Offer Thumbnail Breakpoint

## Overall Status

ACCEPT WITH FINAL MANUAL VISUAL QA PENDING

The desktop/tablet thumbnail breakpoint was corrected without changing offer logic,
image sources, uploads, APIs, or responsive safety behavior.

## Files Changed

- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/docs/SPRINT_7_25_FIX3B_OFFER_THUMBNAIL_BREAKPOINT_REPORT.md`

## Breakpoint Finding

The `80 x 80` thumbnail rule was correctly located inside the narrow-mobile-only
`@media (max-width: 520px)` block. The base desktop and `max-width: 900px` rules were
increased so desktop is no longer limited to a compact mobile-like thumbnail.

## Size Map

| Viewport rule | Previous | New |
| --- | --- | --- |
| Base desktop | `120 x 92` | `132 x 100` |
| `max-width: 900px` | `104 x 88` | `112 x 92` |
| `max-width: 520px` | `80 x 80` | unchanged `80 x 80` |

## Layout Preservation

- The media grid remains top-aligned and fixed-size.
- The image uses the existing real source with `object-fit: cover`.
- The media wrapper does not stretch to the card height.
- Actions remain in their own area; no images or placeholders were duplicated or moved.
- Existing full-page mobile overflow safeguards and internal filter-row scrolling remain
  unchanged.

## Verification

- `npm.cmd run build` in `apps/merchant_panel`: PASS
- `node scripts/check-panel-text-corruption.js`: PASS

## Manual QA

1. On a desktop viewport, inspect a real offer image in the browser console; it should
   display around `132 x 100`, not `80 x 80`.
2. At `390 x 844`, confirm the thumbnail remains around `80 x 80` and the page does
   not horizontally overflow.
3. Confirm the image is clearer on desktop, top-aligned, separate from actions, and
   never paired with a `بدون صورة` placeholder.

## Known Limitations

- Perceived image sharpness still depends on the original uploaded media; this patch
  changes only display dimensions and does not process image assets.

## Final Recommendation

Do not commit, merge, or tag automatically. Complete the focused desktop/mobile visual
QA, then request explicit approval for the next step.
