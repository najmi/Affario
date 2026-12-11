# Sprint 6.2B-B — Merchant Rejection Reason Visibility

## Overall Status

PASS for the focused Merchant Panel UX patch.

Rejected offers now show the admin rejection reason in the merchant dashboard offer card and near the top of the rejected offer edit form.

## Files Changed

- `apps/merchant_panel/src/lib/api.ts`
- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_2B_B_MERCHANT_REJECTION_REASON_VISIBILITY_REPORT.md`

## Backend Response Mapping

Backend response mapping was not needed.

Read-only inspection confirmed `backend/src/merchant/merchant-api.service.ts` already returns:

- `rejectionReason`
- `merchantVisibleReviewNote`

The Merchant Panel type was updated to include those existing fields.

## Rejection Reason Field / Source

The Merchant Panel displays the first available value from:

1. `merchantVisibleReviewNote`
2. `rejectionReason`
3. fallback: `لم يتم تسجيل سبب الرفض.`

## Merchant Offer Card Changes

Rejected offer cards now show a `سبب الرفض` notice before confirmation/actions.

The notice includes:

- the rejection reason or fallback text
- helper text: `يرجى تعديل العرض حسب الملاحظة ثم إرساله للمراجعة مرة أخرى.`

The existing edit and submit-for-review actions are preserved.

## Merchant Edit Page Changes

Rejected offer edit pages now show a rejection notice near the top of the form before the main fields.

The notice includes:

- title: `سبب رفض العرض`
- rejection reason or fallback text
- helper text: `عدّل البيانات المطلوبة ثم أرسل العرض للمراجعة مرة أخرى.`

Editing is not blocked by the notice.

## Preserved Behavior

- Merchant login unchanged.
- Merchant logout/session behavior unchanged.
- Owner/staff behavior unchanged.
- Offer list loading unchanged.
- Offer edit loading unchanged.
- Save draft behavior unchanged.
- Submit-for-review behavior unchanged.
- Image upload behavior unchanged.
- Rejected offers remain editable by owner.
- Pending-review offers remain locked.
- Staff remains read-only.
- Arabic RTL layout preserved.
- Affario spelling preserved.

## Commands Run

Read-only inspection commands only:

- Inspected Merchant Panel source files.
- Inspected backend merchant response mapping for `rejectionReason` and `merchantVisibleReviewNote`.

No build, lint, tests, dev server, backend command, Prisma command, browser verification, or destructive command was run.

## Known Limitations / TODOs

- Manual browser verification is still needed to confirm actual rejected offer data appears with current local seed/test data.
- If historical rejected offers have no stored reason, the fallback text is shown.

## UX/Product Opportunities

1. Manage rejection reason templates from Admin settings later.
2. Highlight exact fields that need fixing.
3. Add a merchant checklist before resubmission.
4. Require an image before submit-for-review.
5. Show approval/publishing status more clearly: معتمد، نشط، مجدول للنشر، منتهي.
6. Notify merchant after rejection.
7. Track rejection history/audit log later.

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

- `http://localhost:3001`

Login:

- `merchant.owner@affario.local`
- `AffarioMerchant123!`

Verify:

- Merchant login still works.
- Rejected offer cards show `سبب الرفض`.
- Existing rejection reason appears when available.
- Fallback text appears when no reason exists.
- Helper text appears on rejected cards.
- Rejected cards still show edit and submit-for-review actions where applicable.
- Opening a rejected offer edit page shows the rejection notice near the top.
- Editing and saving rejected offers still works.
- Submitting rejected offers for review still works.
- Pending-review offers remain locked.
- Staff remains read-only.
- Image upload behavior is not broken.

## Scope Compliance

- No user app files modified.
- No admin panel files modified.
- No backend behavior modified.
- No database schema or migration files modified.
- No admin approve/reject behavior changed.
- No packages added.
- No destructive command was used.

## Final Recommendation

Accept Sprint 6.2B-B after manual browser verification confirms rejected offers show their rejection reason on the card and edit page.
