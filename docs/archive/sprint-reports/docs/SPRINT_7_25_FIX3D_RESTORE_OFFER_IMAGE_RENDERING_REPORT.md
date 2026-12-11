# Sprint 7.25 Fix 3D - Restore Offer Image Rendering

## Overall Status

ACCEPT WITH FINAL MANUAL VISUAL QA PENDING

Offer image rendering now preserves the full source image inside the existing preview
box rather than cropping high-detail square images.

## Files Changed

- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/docs/SPRINT_7_25_FIX3D_RESTORE_OFFER_IMAGE_RENDERING_REPORT.md`

## Rendering Fix

The previous visual polish introduced `object-fit: cover` for `.offer-thumb img`.
That crops a square `1536 x 1536` source inside rectangular preview boxes. The rule is
now `object-fit: contain`, so the complete image remains visible and recognizable.

The image element also uses `var(--surface)` as its neutral background, making any
intentional contain letterboxing look consistent with the panel rather than accidental.

## Preserved Behavior

- Preview dimensions from Fix 3C remain unchanged.
- Images remain centered by the existing thumbnail grid layout and top-aligned with
  offer content.
- The thumbnail/placeholder remains separate from actions.
- Each card still shows one real image or one `بدون صورة` placeholder, never both.
- No image URL, upload, API, backend, database, offer, filter, sorting, action, or
  branch behavior changed.
- Existing mobile overflow safeguards remain unchanged.

## Verification

- `npm.cmd run build` in `apps/merchant_panel`: PASS
- `node scripts/check-panel-text-corruption.js`: PASS

## Manual QA

1. Open an offer with a square detailed image and confirm its full content is visible
   without cropping.
2. Confirm the image details look more recognizable in the current preview box.
3. Confirm an offer without media still shows one placeholder.
4. Confirm actions remain separate and mobile has no horizontal page overflow.

## Known Limitations

`contain` can show neutral letterboxing when an image aspect ratio differs from the
preview box. This is intentional to preserve the full image without cropping.

## Final Recommendation

Do not commit, merge, or tag automatically. Complete the focused visual QA before
approving the next step.
