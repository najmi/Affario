# Sprint 7.25 Fix 2 - Final Merchant Polish, Branch Filters, and Store Image Audit

## Overall Status

ACCEPT WITH FINAL MANUAL QA PENDING

The Merchant Panel production build and text-corruption scan pass. The patch is
limited to presentation, local branch-list filtering, and documentation. No commit,
merge, or tag was created.

## Files Changed

- `apps/merchant_panel/src/app/globals.css`
- `apps/merchant_panel/src/app/store-profile/page.tsx`
- `docs/archive/sprint-reports/docs/SPRINT_7_25_FIX2_FINAL_MERCHANT_POLISH_BRANCH_FILTERS_STORE_IMAGE_AUDIT_REPORT.md`

## Scope Confirmation

- No backend, Prisma schema, migration, API contract, dependency, User App, or Admin
  Panel files were modified.
- No offer lifecycle, authentication, session, permission, review, activation, or
  branch mutation behavior changed.
- No API calls or data mapping changed.

## Filter Count Contrast

Unselected offer-status filters retain status-colored labels and light borders, while
their numeric badges now use a matching light tint with status-colored text. Selected
filters retain a status-color background and white label, but their count badge is now
solid white with the matching status color for high contrast.

This applies to all, draft, pending review, rejected, scheduled, active, and expired
filters. Existing group count badges already use light status-family backgrounds with
colored text and were preserved.

## Sort Audit

No sort-code change was required. The current client-side implementation is correct:

- `آخر تعديل` uses `updatedAt` descending, falling back to `createdAt` only when an
  update timestamp is unavailable.
- `الأحدث إنشاءً` uses `createdAt` descending.
- Backend merchant offer responses include both ISO `createdAt` and `updatedAt`.

The two options can appear identical when the selected offers have equal timestamps or
when an offer has not been modified after creation. This is a data-observation
limitation, not a duplicate sort mapping.

## Offer Image Spacing

The existing top-aligned, non-stretching thumbnail grid was preserved and tightened:

- Desktop thumbnail box: `88 x 80` pixels.
- Medium layout thumbnail box: `80 x 76` pixels.
- Narrow mobile thumbnail box: `68 x 68` pixels.

The image/placeholder remains separate from actions and still renders exactly one real
image or one existing `بدون صورة` placeholder. No images were duplicated or invented.

## Local Branch Filters

The Store Profile branch section now has one local, client-side filter row in RTL
order:

- `الكل` with total branch count.
- `نشطة` with active branch count.
- `غير نشطة` with inactive branch count.

The default is `الكل`. Counts and visible branches are derived from the existing
already-sorted in-memory list, so existing branch ordering is preserved. A compact
empty state appears when an applied filter has no matching branches. The filter row
uses blue, green, and slate status families with readable selected/unselected badges;
on mobile it scrolls internally rather than widening the page.

## Store Image Audit

Final status: **B - Partially supported.**

### Data Model

`Store` already has nullable `logoImageId` and `coverImageId` fields. `MediaAsset`
stores media metadata and the public `imageUrl`.

### Backend

- `POST /media/uploads` supports `store_logo` and `store_cover` purposes.
- `PATCH /merchant/store/media` accepts `logoImageId` and/or `coverImageId`.
- The media-link endpoint is restricted to `merchant_owner` and validates the media
  purpose before linking it.
- Public store responses include both image IDs and resolved logo/cover URLs.

### Merchant Panel

The existing client and Store Profile UI do not expose a store-logo/cover upload and
link flow. The currently available client helper is limited to offer-image upload and
attachment. Store Profile also has no safe existing-image preview flow.

### User App

The User App public store models parse `logoImageId`, `logoImageUrl`, `coverImageId`,
and `coverImageUrl`. Store cards, store details, search, and favorites render those
URLs when present, with initials/storefront fallbacks when absent.

### Safe Follow-up

Implement a dedicated Merchant Panel store-media feature in a later approved sprint:

1. Add client helpers for uploading `store_logo`/`store_cover` and linking the returned
   media IDs through `PATCH /merchant/store/media`.
2. Restrict the UI to merchant owners to match the link endpoint.
3. Add preview, upload-error, and loading handling using real public image URLs.
4. Use neutral initials/storefront fallbacks, never the Affario logo as a store-image
   fallback.

No store-media UI was added in this sprint because it would require new client/UI
wiring beyond the permitted narrow polish scope.

## Verification

- `npm.cmd run build` in `apps/merchant_panel`: PASS
- `node scripts/check-panel-text-corruption.js`: PASS

## Manual QA Checklist

Dashboard:

1. Select every offer status and confirm its count is visible selected and unselected.
2. Confirm group count badges remain visible and groups open/close normally.
3. Compare `آخر تعديل` and `الأحدث إنشاءً` on offers with different created/updated
   timestamps.
4. Confirm each card shows one compact image or one placeholder, never both.
5. Confirm no full-page horizontal overflow on mobile.

Store Profile:

1. Confirm branch filters show correct counts for all, active, and inactive branches.
2. Confirm each filter changes only visible branches and retains their existing order.
3. Confirm the matching-empty state, edit, deactivate, and reactivate paths still work.
4. Confirm the mobile filter row scrolls internally and does not cause page overflow.

## Known Limitations

- Store image upload/linking is backend-ready but Merchant Panel UI/client wiring is
  intentionally deferred.
- Sort options require offers with meaningfully different creation and update times to
  visibly produce different order.

## Final Recommendation

Do not merge automatically. Complete the focused manual QA checklist, then request
explicit approval before commit, merge, or stable tagging.
