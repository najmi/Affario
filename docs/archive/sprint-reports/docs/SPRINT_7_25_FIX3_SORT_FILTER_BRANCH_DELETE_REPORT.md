# Sprint 7.25 Fix 3 - Sort, Filter Counts, Branch Cards, and Delete Audit

## Overall Status

PARTIAL - UI FIXES PASS, SORT BLOCKED BY BACKEND TIMESTAMP MAINTENANCE

The Merchant Panel build and text-corruption scan pass. Selected/unselected count
contrast and branch-card consistency were corrected. The requested distinct sort
behavior cannot be achieved reliably until the backend refreshes `updatedAt` on offer
edits. No backend code was modified because this sprint explicitly forbids it.

## Files Changed

- `apps/merchant_panel/src/app/globals.css`
- `apps/merchant_panel/src/app/store-profile/page.tsx`
- `docs/archive/sprint-reports/docs/SPRINT_7_25_FIX3_SORT_FILTER_BRANCH_DELETE_REPORT.md`

## Scope Confirmation

- No backend, database, Prisma schema, migration, API contract, dependency, User App,
  or Admin Panel files were modified.
- No offer lifecycle, review, permissions, session, sorting dropdown values, group
  behavior, count logic, or branch activation behavior changed.
- No commit, merge, or tag was created.

## Sort Root Cause

The dashboard comparator is already correctly distinct:

- `آخر تعديل`: descending `updatedAt`, falling back to `createdAt` only if missing.
- `الأحدث إنشاءً`: descending `createdAt`.

The backend returns both fields, but the root cause is in timestamp maintenance:

- `Deal.updatedAt` is declared with `@default(now())`, not Prisma `@updatedAt`.
- `MerchantApiService.updateOffer()` does not explicitly set `updatedAt: new Date()`.
- Therefore, editing an older offer can leave its returned `updatedAt` equal to its
  original creation-era value. The client then correctly sorts the new offer first in
  both modes because the server data does not record the edit time.

No client-only workaround was added because it would be temporary, fail after refresh,
and misrepresent server data.

### Required Follow-up

In an approved backend maintenance sprint, explicitly update `updatedAt` in deal
mutation paths (offer edit, submission/status changes where applicable, and any media
change intended to count as an edit), then add a regression test using an older edited
offer and a newer untouched offer.

## Filter Count Contrast Fix

The selected-count issue was a CSS cascade problem: general status count styles could
override the selected badge background. The selected count selector now explicitly
targets every status (`all`, `draft`, `pending`, `rejected`, `scheduled`, `active`, and
`expired`) with a solid white badge, visible border, and status-colored numeral.

Unselected filters retain status-colored text with a light tinted count badge. Group
count badges retain the same readable light-tint/status-text principle. Counts and
filter click behavior are unchanged.

## Offer Image Spacing

The existing compact, fixed, top-aligned thumbnail/placeholder structure remains in
place. It has no image-column stretch or action-area placement, and still renders one
real image or one `بدون صورة` placeholder. No image/upload behavior changed.

## Branch Card Consistency

Branch cards now use a consistent content/action structure:

- Fixed visual order: name, location, contact line, status/actions.
- The contact line has a minimum height, so cards with and without a number align.
- Real phone/WhatsApp values render in an explicit LTR span.
- The Arabic no-contact fallback remains in the same contact-line slot without being
  forced into LTR direction.
- Existing two-column desktop, one-column mobile, local branch filters, editing,
  deactivation, and reactivation behavior are unchanged.

## Branch Delete Audit

Final status: **B - Safe deactivation only.**

- The only `DELETE /merchant/branches/:id` endpoint is intentionally named and
  implemented as `disableBranch`.
- It changes the branch status to `inactive`; it does not delete the record.
- It is limited to `merchant_owner`, and the Merchant Panel client already invokes it
  as the existing deactivate action.
- `PATCH /merchant/branches/:id/activate` safely reactivates the same branch.
- No destructive delete/archive endpoint with linked-offer handling exists.

No delete button was added. The current safe merchant action is `إلغاء تفعيل`. A future
archive/delete design must define how branch-scoped offers and historical audit data
are retained or blocked before any destructive UI is introduced.

## Verification

- `npm.cmd run build` in `apps/merchant_panel`: PASS
- `node scripts/check-panel-text-corruption.js`: PASS

## Manual QA Checklist

Dashboard:

1. Select every status filter and verify selected/unselected count visibility.
2. Confirm group count badges remain visible and groups still open/close.
3. Create a new offer, edit an older draft, then verify the current backend timestamp
   blocker before accepting sort behavior.
4. Confirm one compact image or one placeholder and separate offer actions.

Store Profile:

1. Confirm all/active/inactive branch filters retain correct counts and ordering.
2. Confirm a branch with contact data and one without align their contact row.
3. Confirm phone/WhatsApp is LTR.
4. Confirm edit, deactivate, and reactivate still work.
5. Confirm no full-page mobile overflow and internal filter scrolling only.

## Known Limitations

- Distinct created-versus-updated offer sorting is blocked until backend mutations
  persist a fresh `updatedAt` timestamp.
- Merchant branch deletion is intentionally unavailable; safe deactivation is the
  existing supported behavior.

## Final Recommendation

DO NOT MERGE YET. The UI fixes are ready for manual review, but the sort acceptance
criterion needs an approved backend timestamp-maintenance patch before Sprint 7.25 can
be accepted.
