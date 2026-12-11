# Sprint 6.1F - Compact Offer Form Layout + Mobile Comfort

## Overall Status

PASS - focused Merchant Panel form layout polish completed for manual verification.

## Files Changed

- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1F_COMPACT_OFFER_FORM_REPORT.md`

## Layout Changes

- Grouped the offer draft form into compact visual sections:
  - basic offer data
  - offer scope and dates
  - discount details
  - terms and image
- Kept the existing form flow, field order, Arabic RTL direction, and owner/staff behavior.
- Kept save/cancel actions outside the grouped sections.

## Spacing Reductions

- Reduced general form grid gaps.
- Reduced field gaps.
- Slightly reduced input/select/textarea padding and radius.
- Reduced upload box height and preview height so the image area is more comfortable on smaller screens.

## Desktop And Mobile Improvements

- Form sections now provide clearer scanning without changing the feature set.
- Two-column groups remain on wider screens.
- Form section two-column groups collapse to one column on mobile.
- Upload area is shorter on mobile while preserving image preview, selected-image warning, and upload controls.

## Preserved Behaviors

- Image upload behavior preserved.
- Image validation preserved.
- Unsaved selected image warning preserved.
- Submit-for-review behavior unchanged.
- Category/subcategory logic unchanged.
- Store-category restriction unchanged.
- Staff read-only behavior unchanged.
- No backend, user app, admin panel, database, or root configuration files were modified.

## Commands Run

- `git status --short -- apps/merchant_panel apps/user_app apps/admin_panel backend database`
  - Result: failed because the current workspace was not detected as a Git repository.
- No build, lint, test, dev-server, backend, Prisma, or browser commands were run; manual verification left to user.

## Manual Verification Steps

1. Start backend:
   `cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\backend"`
   `npm.cmd run start:dev`
2. Start Merchant Panel:
   `cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\merchant_panel"`
   `$env:NEXT_PUBLIC_AFFARIO_API_BASE_URL="http://localhost:3000"`
   `npm.cmd run dev -- -p 3001`
3. Login as merchant owner.
4. Open create/edit draft offer form.
5. Verify the form is more compact on desktop and mobile widths.
6. Verify image selection/upload warning still works.
7. Verify staff read-only behavior remains unchanged.

## Scope Compliance

- `apps/user_app` was not modified.
- `apps/admin_panel` was not modified.
- `backend` was not modified.
- `database` was not modified.
- No create/edit behavior changes beyond layout grouping.
- No submit-for-review changes.
- No image upload behavior changes.
- Product spelling remains Affario.

## Final Recommendation

Manual verify Sprint 6.1F in the browser. If the compact layout is comfortable and existing form behavior is unchanged, accept the polish patch.
