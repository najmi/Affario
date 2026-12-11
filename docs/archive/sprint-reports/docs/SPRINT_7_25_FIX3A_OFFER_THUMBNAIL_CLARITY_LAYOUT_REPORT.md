# Sprint 7.25 Fix 3A - Offer Thumbnail Clarity and Media Layout

## Overall Status

ACCEPT WITH FINAL MANUAL VISUAL QA PENDING

The focused CSS-only media layout patch builds successfully and the text-corruption scan
passes. No business logic, image behavior, API, backend, database, or dependency was
changed.

## Files Changed

- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/docs/SPRINT_7_25_FIX3A_OFFER_THUMBNAIL_CLARITY_LAYOUT_REPORT.md`

## Corrected Interpretation

The earlier instruction to remove empty space was corrected: the problem was media
wrapper balance, not thumbnail size itself. Shrinking thumbnails made real offer images
look icon-like and less legible. This patch restores clear fixed thumbnail sizes while
preserving a top-aligned, non-stretching media wrapper.

## Size Changes

| Layout | Previous | New |
| --- | --- | --- |
| Desktop | `88 x 80` | `120 x 92` |
| Medium/tablet | `80 x 76` | `104 x 88` |
| Narrow mobile | `68 x 68` | `80 x 80` |

## Media Layout Behavior

- The offer card grid retains `align-items: start` and content-driven height.
- The thumbnail/placeholder retains a fixed size, `align-self: start`, and does not
  stretch to match the card’s text/action height.
- Content remains constrained with `min-width: 0`, avoiding overflow.
- The action area remains below content and separate from media.

## Image And Placeholder Confirmation

The existing render rule remains unchanged: each card shows exactly one real image or
one `بدون صورة` placeholder in the same thumbnail box. No images were duplicated,
generated, uploaded, copied, or moved into the action area.

## Mobile Responsiveness

The narrow-mobile thumbnail is restored to `80 x 80`, which remains compact without
looking tiny. Existing responsive grid columns, metadata wrapping, internal filter-row
scrolling, and full-page overflow safeguards remain unchanged.

## Verification

- `npm.cmd run build` in `apps/merchant_panel`: PASS
- `node scripts/check-panel-text-corruption.js`: PASS

## Manual QA Checklist

Desktop:

1. Open an offer group with a real image and confirm the thumbnail is clearly readable.
2. Confirm the media box is top-aligned and does not create a tall empty column.
3. Confirm actions remain separate from the image.
4. Confirm an offer without an image shows one compact placeholder only.

Mobile at `390 x 844`:

1. Confirm the `80 x 80` thumbnail remains clear without pushing content off-screen.
2. Confirm metadata wraps, actions remain tappable, and the page has no horizontal
   overflow.
3. Confirm no card shows both an image and a placeholder.

## Known Limitations

- Image clarity ultimately depends on the uploaded source image resolution; this patch
  does not process, upscale, or replace media.
- Final visual acceptance requires the requested desktop and mobile manual QA.

## Final Recommendation

Do not merge automatically. Complete the focused visual QA, then request explicit
approval before commit, merge, or tag creation.
