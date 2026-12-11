# Sprint 6.1E-Polish-Fix-2 — Offer Card Visual Balance

## Overall Status

PASS pending manual browser verification.

This patch improves rich offer card visual balance in the Merchant Panel dashboard. It is CSS-only and does not change dashboard logic, grouping, filters, actions, image upload, or backend behavior.

## Files Changed

- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1E_POLISH_FIX_2_CARD_VISUAL_BALANCE_REPORT.md`

## Visual Balance Changes

- Reduced visual weight of offer cards.
- Made thumbnails smaller.
- Replaced heavy metadata boxes with lighter inline chips.
- Made readiness less dominant.
- Reduced mobile card height and crowding.

## Thumbnail / Placeholder Sizing

Desktop:

- Thumbnail changed from a large `150px` column to a `112px` column.
- Thumbnail height reduced to around `96px`.
- Placeholder background is now subtler and less dominant.
- Images still use `object-fit: cover`.

Mobile:

- Medium mobile thumbnail reduced to `86px`.
- Narrow mobile thumbnail reduced to `74px`.
- Thumbnail remains fixed and compact so it does not dominate the card.

## Metadata Layout Changes

Metadata now uses lighter inline chip styling:

- no heavy bordered boxes
- rounded pill appearance
- compact padding
- small inline labels and values

Visible metadata is preserved:

- category/subcategory fallback
- scope
- branch
- date range

## Readiness Display Changes

Readiness remains visible but lighter:

- border removed from readiness panel
- padding reduced
- background kept subtle
- mobile still shows compact readiness summary
- mobile detailed readiness chips remain hidden from the previous compact pass

## Mobile Card Polish

Mobile cards are shorter and easier to scan:

- smaller thumbnail
- tighter grid gap
- smaller card padding
- lighter metadata chips
- compact readiness panel
- existing full-width action buttons remain easy to tap

No horizontal scrolling is intended.

## Preserved Behavior

No logic was changed.

Preserved:

- dashboard loading
- collapsible groups
- default open group behavior
- group open/close
- top filters
- owner edit/submit action rules
- staff read-only behavior
- pending review lock
- image thumbnails/placeholders
- image upload/reopen behavior
- subcategory display/persistence behavior
- store-category backend validation behavior

## Commands Run

No build, lint, tests, dev server, browser verification, backend command, Prisma command, or destructive command was run.

Only scoped read-only inspection commands were run. Manual verification left to user.

## Known Limitations / TODOs

- This is a visual balance pass only.
- No new offer actions, preview, image validation, or readiness logic changes were added.

## UX/Product Opportunities

- Offer preview before submit-for-review.
- Image required before submit-for-review.
- Image size/type guardrails.
- Backend thumbnails for dashboard performance.
- Better readiness score based on actual admin review requirements.
- Archive/copy/withdraw offer actions.
- Grouping by time period later:
  - `عروض هذا الشهر`
  - `عروض الشهر القادم`
  - `عروض منتهية`

## Manual Verification Steps

Start backend:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\backend"
npm.cmd run start:dev
```

Start Merchant Panel:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\merchant_panel"
$env:NEXT_PUBLIC_AFFARIO_API_BASE_URL="http://localhost:3000"
npm.cmd run dev -- -p 3001
```

Open:

```text
http://localhost:3001
```

Manual checks:

- Dashboard loads without runtime errors.
- Groups render and open/close.
- Desktop offer thumbnail is smaller and visually balanced.
- Missing-image placeholder is subtle.
- Metadata looks lighter and easier to scan.
- Readiness is useful but not visually dominant.
- Mobile cards are shorter than the previous version.
- Mobile cards have no horizontal scrolling.
- Top filters and owner/staff action rules still work.

## Scope Compliance

Confirmed not modified:

- `backend`
- `apps/user_app`
- `apps/admin_panel`
- database schema/migrations

No destructive command was used.

## Final Recommendation

ACCEPT Sprint 6.1E-Polish-Fix-2 after manual verification confirms card balance is improved on desktop and mobile.
