# Sprint 6.2C-Fix-3 — Rejected Save Next Action + Dashboard Navigation Polish

## Overall status

PASS WITH MANUAL VERIFICATION PENDING.

This focused Merchant Panel patch improves the path after a rejected offer is corrected and saved as draft, strengthens the `إضافة عرض` CTA, and adds a dashboard back-to-top control for long offer lists.

## Files changed

- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_2C_FIX_3_REJECTED_SAVE_NEXT_ACTION_DASHBOARD_NAV_REPORT.md`

## Rejected-to-draft save detection

The edit form now captures whether the loaded offer was originally `rejected` before save.

After `merchantApi.updateOffer(...)` succeeds, if the returned offer status is `draft`, the form treats it as a corrected rejected offer and keeps the merchant on the edit page.

## Next-action success message

The success message appears on the rejected offer edit page after a real save converts it to draft:

`تم حفظ التعديلات كمسودة. يمكنك الآن إرسال العرض للمراجعة.`

This message is not shown for normal draft saves, failed saves, or rejected saves blocked by the no-change guardrail.

## Send to review now behavior

The edit form now shows a next-action panel with:

`إرسال للمراجعة الآن`

When clicked:

- Uses the existing `merchantApi.submitOffer(...)` endpoint.
- Shows confirmation: `هل تريد إرسال العرض للمراجعة؟`
- Does not submit automatically.
- Disables duplicate clicks while submitting.
- Updates the loaded offer with the submitted response.
- Hides the next-action panel after success.
- Shows `تم إرسال العرض للمراجعة`.

If submit fails, the error is shown and the offer remains draft.

## Stay-as-draft behavior

The merchant can ignore `إرسال للمراجعة الآن` and remain on the draft page. The patch intentionally avoids redirecting to the dashboard for the rejected-to-draft save case.

Normal draft saves keep the existing redirect behavior.

## Preserved guardrails

- Rejected direct submit from the dashboard remains blocked with a visible message.
- Rejected save without changes remains blocked with the existing visible message.
- Rejected offers become draft only after a real edit/save.
- Draft offers can still be submitted.
- `pending_review` offers remain locked.
- Staff remains read-only.

## Add Offer CTA visual distinction

`إضافة عرض` now displays as:

`+ إضافة عرض`

It uses a stronger green primary CTA style, separate from the blue active filter buttons, with its own shadow and spacing.

The existing Add Offer navigation is preserved.

## Back-to-top behavior

The Merchant Dashboard now includes a fixed `↑ العودة للأعلى` button.

Behavior:

- Appears only on the dashboard, not edit forms.
- Uses smooth scroll to return to the top.
- Works on desktop and mobile.
- Sits in the lower-left area to avoid the primary offer actions.

## Preserved behavior

- Merchant login/logout/session behavior unchanged.
- Offer list loading unchanged.
- Offer edit loading unchanged.
- Save draft unchanged for normal draft saves.
- Save draft with selected image preserved.
- Existing image upload preserved.
- Rejection reason visibility preserved for currently rejected offers.
- Status filters and counts preserved.
- Arabic RTL preserved.
- Affario spelling preserved.

## Commands run

Scoped read-only inspection commands only:

- `Get-Content` for the attached request and touched files.
- `Select-String` for existing API/form/dashboard/CSS inspection.

No build, lint, tests, dev server, browser verification, backend commands, Prisma commands, or destructive commands were run. Manual verification left to user.

## Known limitations / TODOs

- The submit-now confirmation uses the native browser confirmation dialog.
- Back-to-top is always available on the dashboard rather than appearing only after scroll.
- The next-action flow does not implement combined save-and-submit in one click.

## UX/Product Opportunities

1. Add a combined `حفظ وإرسال للمراجعة` button later.
2. Add rejected offer correction checklist.
3. Add rejection history/timeline.
4. Add admin comparison view for resubmitted offers.
5. Add toast notification system later.
6. Add floating Add Offer action on mobile later.
7. Add advanced filters: date, category, branch, missing image.

## Manual verification steps

1. Start backend.
2. Start Merchant Panel.
3. Login as merchant owner.
4. Open a rejected offer.
5. Click `حفظ المسودة` without changes and confirm the no-change guardrail remains.
6. Make a real edit.
7. Click `حفظ المسودة`.
8. Confirm the success message appears.
9. Confirm `إرسال للمراجعة الآن` appears.
10. Click `إرسال للمراجعة الآن`.
11. Confirm `هل تريد إرسال العرض للمراجعة؟` appears.
12. Confirm submit moves the offer to `بانتظار المراجعة`.
13. Confirm choosing not to submit leaves the offer as draft.
14. Confirm `+ إضافة عرض` is visually distinct from filters.
15. Confirm Add Offer navigation still works.
16. Confirm `العودة للأعلى` scrolls to the top on a long dashboard.
17. Confirm mobile layout remains readable.

## Scope compliance

- `apps/admin_panel` not modified.
- `apps/user_app` not modified.
- `backend` not modified.
- Database schema/migrations not modified.
- No packages added.
- No destructive command used.
