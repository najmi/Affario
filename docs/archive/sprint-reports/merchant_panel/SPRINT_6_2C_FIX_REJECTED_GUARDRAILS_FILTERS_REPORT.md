# Sprint 6.2C-Fix — Rejected Offer Resubmission Guardrails + Status Filters Polish

## Overall status

PASS WITH MANUAL VERIFICATION PENDING.

This patch keeps the rejected-offer lifecycle clear for merchants: rejected offers must be edited and saved with a real change before they can be submitted for review again.

## Files changed

- `backend/src/merchant/merchant-api.service.ts`
- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_2C_FIX_REJECTED_GUARDRAILS_FILTERS_REPORT.md`

## Current rejected-save behavior found

Rejected offers were editable by merchant owners. A backend update had already moved rejected offers to `draft` on save, but the edit screen did not prevent saving with no real changes.

## Current rejected-direct-submit behavior found

The dashboard treated rejected offers as submittable, so clicking `إرسال للمراجعة` opened the confirmation dialog. The backend submit endpoint also accepted `rejected`, which made direct resubmission possible or confusing depending on UI state.

## Rejected direct-submit guardrail added

The Merchant Panel now blocks direct submit attempts for rejected offers before showing confirmation or calling the submit endpoint.

Message shown:

`لا يمكن إرسال العرض المرفوض مباشرة للمراجعة. يرجى تعديل العرض وحفظه كمسودة أولاً.`

The backend submit endpoint now defensively accepts only `draft` offers for merchant submit-for-review.

## No-change save guardrail added

The rejected offer edit form stores an initial form snapshot and compares it with the current form before saving.

If the offer is still `rejected` and no meaningful change was made, save is blocked with:

`لم يتم إجراء أي تعديل على العرض. عدّل البيانات المطلوبة ثم احفظ المسودة.`

Meaningful changes include form field changes or image changes/uploads tracked during the edit session.

## Backend lifecycle change made

`PATCH /merchant/offers/:id` still allows only editable merchant states: `draft` and `rejected`.

When the existing offer is `rejected` and the merchant saves an actual update, backend status becomes `draft`.

`PATCH /merchant/offers/:id/submit` now requires existing status `draft`, so rejected offers cannot be submitted directly through the API.

## Merchant Panel UI changes for rejected to draft

The edit form stores the updated offer returned by `merchantApi.updateOffer(...)`, resets the dirty snapshot, and shows:

`تم حفظ التعديلات كمسودة. يمكنك إرسال العرض للمراجعة مرة أخرى.`

## Rejection reason after rejected to draft save

The patch does not delete rejection reason fields. They may remain stored for future history, but the active rejection warning is shown only while `offer.status === "rejected"`.

After the offer becomes `draft`, it should appear as `مسودة`, not as a currently rejected offer.

## Status filters added / updated

Dashboard top filters include:

- `الكل`
- `مسودة`
- `بانتظار المراجعة`
- `مرفوض`
- `مجدول للنشر`
- `نشط`
- `منتهي`

The all-offers grouped view can also show `معتمد` if returned by the existing merchant display helper.

## Filter logic

Filters use derived merchant display status via `merchantOfferStatusDisplay(offer)`, not raw backend status only.

This preserves date-aware display behavior for approved/future/current/expired offers.

## Filter counts behavior

Counts are derived from the same merchant display grouping used for filtering:

- `مسودة`
- `بانتظار المراجعة`
- `مرفوض`
- `مجدول للنشر`
- `نشط`
- `منتهي`

## Add Offer button separation / styling

`إضافة عرض` now uses a separate wrapper and `add-offer-action` class, visually separating it from the status filter buttons while preserving the same navigation target.

## Preserved behavior

- `pending_review` lock preserved.
- Merchant staff read-only behavior preserved.
- Owner edit/save behavior preserved.
- Image save/upload behavior preserved.
- Rejection reason visibility preserved for currently rejected offers.
- Submit-for-review preserved for draft offers.
- Arabic RTL preserved.
- Product spelling remains Affario.

## Commands run

Scoped read-only inspection commands only:

- `Get-Content` for attached request and touched files.
- `Select-String` for backend and Merchant Panel lifecycle inspection.

No build, lint, tests, dev server, browser verification, Prisma commands, or destructive commands were run. Manual verification left to user.

## Known limitations / TODOs

- No deep semantic diff is attempted; the dirty check is practical field comparison plus image-change tracking.
- Rejection history/timeline is not implemented.
- Stored rejection reason is not cleared when status becomes draft.
- Manual verification is still needed for browser flow and backend response behavior.

## UX/Product Opportunities

1. Add rejection history/timeline later.
2. Show previous rejection reason in collapsed history after the offer becomes draft.
3. Add merchant checklist before resubmission.
4. Add admin comparison view for resubmitted offers.
5. Add audit log for status transitions.
6. Add offer copy/duplicate action for expired offers.
7. Add archive/stop offer policy later.
8. Add advanced merchant filters: date, category, branch, image missing.
9. Require image before submit-for-review later.

## Manual verification steps

1. Start backend.
2. Start Merchant Panel.
3. Login as `merchant.owner@affario.local`.
4. Confirm rejected offer card direct submit shows the guardrail message and no confirmation dialog.
5. Open a rejected offer edit page.
6. Click `حفظ المسودة` without changes and confirm it is blocked.
7. Make a real edit and save.
8. Confirm the offer becomes `مسودة`.
9. Confirm it no longer appears under `مرفوض`.
10. Confirm it can then be submitted for review.
11. Confirm pending review offers remain locked.
12. Confirm staff remains read-only.
13. Confirm image save/upload still works.
14. Confirm filters and counts match visible offers.
15. Confirm `إضافة عرض` remains visually distinct and navigates correctly.

## Scope compliance

- `apps/admin_panel` not modified.
- `apps/user_app` not modified.
- Database schema/migrations not modified.
- No packages added.
- No destructive command used.
- No broad redesign performed.
