# Sprint 6.2C-Fix-4 — Post Submit Navigation from Merchant Edit Page

## Overall status

PASS WITH MANUAL VERIFICATION PENDING.

This focused patch improves the Merchant Panel edit-page UX after a corrected draft is submitted for review.

## Files changed

- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_2C_FIX_4_POST_SUBMIT_NAVIGATION_REPORT.md`

## Post-submit success message

After `إرسال للمراجعة الآن` succeeds from the offer edit page, the form now shows a dedicated success panel above the locked notice.

Message:

`تم إرسال العرض للمراجعة بنجاح.`

Helper:

`سيتم قفل العرض حتى يصدر قرار الإدارة.`

## Return to offer list action

The success panel includes:

`العودة إلى قائمة العروض`

Clicking it calls `router.push("/dashboard")`, returning the merchant to the dashboard / offer list.

## Auto-submit / auto-redirect behavior

- No auto-submit behavior was introduced.
- The existing confirmation remains: `هل تريد إرسال العرض للمراجعة؟`
- No immediate auto-redirect was introduced after submit.
- The merchant explicitly chooses `العودة إلى قائمة العروض`.

## Preserved behavior

- `pending_review` lock preserved.
- Rejected correction workflow preserved.
- No-change save guardrail preserved.
- Dashboard rejected direct-submit guardrail preserved.
- Save draft with selected image preserved.
- Existing image upload preserved.
- Staff read-only preserved.
- Status filters preserved.
- Add Offer CTA separation preserved.
- Dashboard back-to-top control preserved.
- Arabic RTL preserved.
- Affario spelling preserved.

## Commands run

Scoped read-only inspection commands only:

- `Get-Content` for the attached request.
- `Select-String` for changed form/CSS snippets.

No build, lint, tests, dev server, browser verification, backend commands, Prisma commands, or destructive commands were run. Manual verification left to user.

## Known limitations / TODOs

- The submit confirmation still uses the native browser confirmation dialog.
- The success panel stays on the edit page until the merchant chooses the return action.
- No toast notification system was added.

## UX/Product Opportunities

1. Auto-return to dashboard with `بانتظار المراجعة` filter after a short delay.
2. Add combined `حفظ وإرسال للمراجعة` button later.
3. Add toast notification system later.
4. Add review status timeline for merchants.
5. Add link to view all pending review offers.

## Manual verification steps

1. Start backend.
2. Start Merchant Panel.
3. Login as merchant owner.
4. Open a rejected offer.
5. Make a real edit and save as draft.
6. Confirm `إرسال للمراجعة الآن` appears.
7. Click `إرسال للمراجعة الآن`.
8. Confirm the confirmation dialog appears.
9. Confirm submit succeeds.
10. Confirm the success panel appears above the locked notice.
11. Click `العودة إلى قائمة العروض`.
12. Confirm the dashboard / offer list opens.
13. Confirm pending review remains locked.

## Scope compliance

- `backend` not modified.
- `apps/admin_panel` not modified.
- `apps/user_app` not modified.
- Database schema/migrations not modified.
- No packages added.
- No destructive command used.
