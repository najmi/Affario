# Sprint 6.2C-Fix — Rejected Save to Draft + Merchant Status Filters Polish

## Overall status

PASS WITH MANUAL VERIFICATION PENDING.

This focused patch updates rejected-offer save behavior and improves Merchant Panel offer filters without adding new workflows or changing the dashboard design direction.

## Files changed

- `backend/src/merchant/merchant-api.service.ts`
- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_2C_FIX_REJECTED_SAVE_FILTERS_POLISH_REPORT.md`

## Current rejected-save behavior found

Merchant owners could edit rejected offers, but saving the edit kept the backend status as `rejected`. That made the offer continue to show as rejected even after the merchant had made changes.

## Backend lifecycle change made

`PATCH /merchant/offers/:id` now converts an edited rejected offer back to `draft`:

- If existing status is `rejected`, save sets `status: 'draft'`.
- If existing status is `draft`, status remains unchanged.
- `pending_review`, active, expired, and other locked states remain blocked by the existing edit guard.

## Merchant Panel UI changes for rejected to draft

The edit form now stores the updated offer returned by `merchantApi.updateOffer(...)`. When the edited offer was previously rejected, the success message explains that it was saved as a draft and can be sent for review again.

## Rejection reason after rejected to draft save

The patch does not clear the stored rejection reason fields. The rejection notice remains visible only while the current offer status is `rejected`. After save returns `draft`, the dashboard/form no longer presents it as a currently rejected offer.

## Status filters added or updated

Dashboard filters now include merchant-facing statuses:

- الكل
- مسودة
- بانتظار المراجعة
- مرفوض
- مجدول للنشر
- نشط
- منتهي

The all-offers grouped view can still show an optional `معتمد` group if the derived display status returns it.

## Filter logic

Filters now use the derived merchant display status from `merchantOfferStatusDisplay(offer)` instead of raw backend status only.

This means date-aware display states such as `مجدول للنشر`, `نشط`, and `منتهي` are counted and grouped from the same logic used by offer badges/notices.

## Filter counts behavior

Counts are calculated from the derived merchant display group:

- Draft counts display `مسودة`.
- Pending counts display `بانتظار المراجعة`.
- Rejected counts display `مرفوض`.
- Scheduled counts display `مجدول للنشر`.
- Active counts display `نشط`.
- Expired counts display `منتهي`.

## Add Offer button polish

`إضافة عرض` is now visually separated from status filters using a small wrapper and action-specific class. This keeps it distinct from filter buttons without changing the dashboard flow.

## Preserved behavior

- `pending_review` locked behavior preserved.
- Merchant staff read-only behavior preserved.
- Owner create/edit behavior preserved.
- Image save/upload behavior preserved.
- Rejection reason visibility preserved for currently rejected offers.
- Submit-for-review behavior preserved.
- Arabic RTL and Affario spelling preserved.

## Commands run

Read-only inspection commands only:

- `Select-String` for backend merchant update behavior.
- `Select-String` and `Get-Content` for Merchant Panel dashboard/form/CSS inspection.
- One scoped `git diff` attempt failed due the workspace Git invocation entering no-index usage; no repository state was changed.

No build, lint, tests, dev server, browser verification, backend commands, or destructive commands were run. Manual verification is left to the user as requested.

## Known limitations / TODOs

- Rejection reason fields remain stored after save-to-draft. They are hidden by status, not deleted.
- `معتمد` remains an optional all-view group rather than a separate top-level filter.
- Manual browser verification is still required to confirm the exact saved response and dashboard filter behavior.

## UX / Product opportunities

- Later sprint: add a small dashboard hint explaining that edited rejected offers return to draft.
- Later sprint: decide whether historical rejection notes should be shown in a read-only audit/history area after an offer becomes draft.

## Manual verification steps

1. Start backend.
2. Start Merchant Panel.
3. Login as merchant owner.
4. Open a rejected offer and save valid edits.
5. Confirm saved response/status becomes `draft`.
6. Confirm the offer appears under `مسودة`, not `مرفوض`.
7. Confirm `pending_review` offers remain locked.
8. Confirm merchant staff still cannot edit.
9. Confirm image save/upload behavior still works.
10. Confirm status filters show correct counts and filtered groups.

## Scope compliance

- No `apps/user_app` files modified.
- No `apps/admin_panel` files modified.
- No database schema or migration files modified.
- No submit-for-review feature expansion added.
- No image-upload behavior expansion added.
- No broad redesign performed.
- Product spelling remains Affario.

## Final recommendation

Ready for manual verification. Accept this fix if rejected-offer saves return to draft and the merchant dashboard filters/counts match the derived display statuses.
