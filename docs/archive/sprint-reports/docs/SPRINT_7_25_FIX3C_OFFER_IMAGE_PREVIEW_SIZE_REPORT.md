# Sprint 7.25 Fix 3C - Offer Image Preview Size

## Overall Status

ACCEPT WITH FINAL MANUAL VISUAL QA PENDING

Offer media is now presented as a clear preview rather than a tiny thumbnail, without
changing image sources, upload behavior, actions, or card logic.

## Files Changed

- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/docs/SPRINT_7_25_FIX3C_OFFER_IMAGE_PREVIEW_SIZE_REPORT.md`

## Preview Size Map

| Viewport rule | Previous | New |
| --- | --- | --- |
| Base/default | `132 x 100` | `160 x 120` |
| `max-width: 900px` | `112 x 92` | `144 x 112` |
| `max-width: 520px` | `80 x 80` | `96 x 96` |

## Layout Preservation

- The image and `بدون صورة` placeholder use the same fixed preview box.
- Media remains top-aligned in the offer information area.
- The card content continues to determine card height; the media wrapper does not
  stretch to the full card height.
- `object-fit: cover` is unchanged.
- Actions remain separate from media, with no duplicated image or placeholder.
- Existing responsive width safeguards remain unchanged.

## Verification

- `npm.cmd run build` in `apps/merchant_panel`: PASS
- `node scripts/check-panel-text-corruption.js`: PASS

## Manual QA

1. Inspect a real offer image on desktop: displayed dimensions should be about
   `160 x 120` (or `144 x 112` below the desktop breakpoint), never `112 x 92`.
2. At `390 x 844`, inspect a real offer image: it should be about `96 x 96`.
3. Confirm previews are clearer, actions remain separate, and no card overflows.
4. Confirm an offer without media has one `بدون صورة` placeholder in the same box.

## Known Limitations

Perceived quality still depends on the uploaded source image. This patch changes only
the display box; it does not upscale, modify, or replace media.

## Final Recommendation

Do not commit, merge, or tag automatically. Complete the focused desktop and mobile
visual QA before approving the next step.
