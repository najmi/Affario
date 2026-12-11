# Sprint 6.2C-Fix-2 — Guardrail Messages + Add Offer Button Separation

## Overall status

PASS WITH MANUAL VERIFICATION PENDING.

This focused Merchant Panel patch makes blocked guardrail actions visibly explain themselves and strengthens the visual separation between `إضافة عرض` and status filters.

## Files changed

- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_2C_FIX_2_GUARDRAIL_MESSAGES_ADD_BUTTON_REPORT.md`

## Rejected direct-submit message

The rejected direct-submit guardrail message is now shown inside the affected offer card, near the action the merchant clicked.

Message:

`لا يمكن إرسال العرض المرفوض مباشرة للمراجعة. يرجى تعديل العرض وحفظه كمسودة أولاً.`

The existing page-level error is also kept, but the card-local message is the primary visibility fix.

## Rejected no-change save message

The no-change rejected save message is now also rendered near the bottom save actions in the offer edit form.

Message:

`لم يتم إجراء أي تعديل على العرض. عدّل البيانات المطلوبة ثم احفظ المسودة.`

The existing top-of-form error remains, so the message is visible both near the form context and near the clicked save action.

## Add Offer button layout / styling

`إضافة عرض` is now more clearly separated from filters:

- Uses the primary filled button style.
- Uses `add-offer-action` styling with stronger border/shadow.
- Sits in `quick-action-layout`, separate from `status-filter-row`.
- Desktop layout uses spacing between the primary action and filter group.
- Mobile layout stacks the action and filters so the primary action does not crowd filter buttons.

## Status filters preserved

The derived status filters from Sprint 6.2C-Fix were preserved:

- `الكل`
- `مسودة`
- `بانتظار المراجعة`
- `مرفوض`
- `مجدول للنشر`
- `نشط`
- `منتهي`

No filter logic was changed in this patch.

## Lifecycle behavior unchanged

This patch does not change lifecycle behavior:

- Rejected direct submit remains blocked.
- Rejected save without changes remains blocked.
- Rejected offers become draft only after a real edit/save.
- Draft submit-for-review remains available.

## Preserved behavior

- Image save/upload preserved.
- Staff read-only preserved.
- `pending_review` lock preserved.
- Rejection reason visibility preserved for currently rejected offers.
- Add Offer navigation preserved.
- Arabic RTL preserved.
- Affario spelling preserved.

## Commands run

Scoped read-only inspection commands only:

- `Get-Content` for attached request.
- `Select-String` and scoped `Get-Content` for affected Merchant Panel files.

No build, lint, tests, dev server, browser verification, backend command, Prisma command, or destructive command was run. Manual verification left to user.

## Known limitations / TODOs

- There is still no centralized toast/notification system; messages are rendered inline.
- The form displays the same error near the top and near the save actions for visibility.
- Manual browser verification is still required.

## UX/Product Opportunities

1. Add a toast/notification system for Merchant Panel later.
2. Add field-level correction hints for rejected offers.
3. Add merchant checklist before resubmission.
4. Add rejection history/timeline.
5. Add a floating Add Offer action on mobile later.
6. Add advanced filters: date, category, branch, missing image.

## Manual verification steps

1. Start backend.
2. Start Merchant Panel.
3. Login as merchant owner.
4. Click `إرسال للمراجعة` on a rejected offer.
5. Confirm no confirmation dialog appears.
6. Confirm the rejected submit guardrail message appears inside/near the offer card.
7. Open a rejected offer edit page.
8. Click `حفظ المسودة` without changes.
9. Confirm the no-change guardrail message appears near the save actions.
10. Make a real edit and confirm save still succeeds.
11. Confirm filters still work.
12. Confirm `إضافة عرض` is clearly separate from filters on desktop and mobile.

## Scope compliance

- `backend` not modified.
- `apps/admin_panel` not modified.
- `apps/user_app` not modified.
- Database schema/migrations not modified.
- No packages added.
- No lifecycle behavior changed.
- No destructive command used.
