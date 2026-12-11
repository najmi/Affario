# Sprint 6.2C — Merchant Offer Status Clarity

## Overall Status

PASS for the focused Merchant Panel UX patch.

Merchant offer cards and edit pages now show clearer business-facing status labels and helper text derived from raw status plus offer dates.

## Files Changed

- `apps/merchant_panel/src/lib/api.ts`
- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_2C_MERCHANT_OFFER_STATUS_CLARITY_REPORT.md`

## Backend Changes

No backend changes were needed.

The existing merchant offer response already includes raw status plus `startDate` and `endDate`, which are enough for display-only status derivation.

## Status Mapping / Display Helper

Added `merchantOfferStatusDisplay(offer)` in `apps/merchant_panel/src/lib/api.ts`.

It returns:

- `label`
- `tone`
- `helper`

Mapped statuses:

- `draft` -> `مسودة`
- `pending_review` / `pending` -> `بانتظار المراجعة`
- `rejected` -> `مرفوض`
- `approved` / `active` + future start date -> `مجدول للنشر`
- `approved` / `active` + current in-window date -> `نشط`
- `approved` / `active` + past end date -> `منتهي`
- unclear approved date logic -> `معتمد`

## Date-Derived Status Logic

Date logic is frontend display-only.

- Future `startDate` displays `مجدول للنشر`.
- Current date between `startDate` and `endDate` displays `نشط`.
- Past `endDate` displays `منتهي`.
- Missing or invalid dates fall back to `معتمد`.
- Date-only end dates are treated through the end of that day.

No stored backend status is changed.

## Merchant Offer Card Changes

Offer cards now:

- use the merchant-facing computed status label in the badge.
- show a short status helper notice.
- preserve image preview.
- preserve dates and readiness indicators.
- preserve rejection reason visibility for rejected offers.
- preserve existing edit/submit action rules.

## Merchant Edit Page Changes

Existing offer edit pages now show a status notice near the top.

Rejected edit pages still show the rejection reason notice separately.

Pending-review offers still show locked/read-only behavior.

## Preserved Behavior

- Merchant login/logout unchanged.
- Owner/staff behavior unchanged.
- Offer list loading unchanged.
- Offer edit loading unchanged.
- Save draft unchanged.
- Save draft with selected image preserved.
- Submit-for-review unchanged.
- Image upload and validation unchanged.
- Rejected offers remain editable by owner.
- Pending-review offers remain locked.
- Staff remains read-only.
- Arabic RTL layout preserved.
- Affario spelling preserved.

## Commands Run

Read-only inspection commands only:

- Inspected Merchant Panel API/types, dashboard, edit form, and CSS.

No build, lint, tests, dev server, backend command, Prisma command, browser verification, or destructive command was run.

## Known Limitations / TODOs

- Status grouping/filter counts still follow existing raw status groups; this sprint did not add new filters for active/scheduled/expired.
- Display status depends on browser date/time.
- Backend lifecycle behavior remains unchanged.

## UX/Product Opportunities

1. Add offer copy/duplicate action for expired offers later.
2. Add archive/stop offer policy later.
3. Add merchant filters by status: active, draft, rejected, pending review, expired.
4. Require image before submit-for-review later.
5. Show public visibility preview: visible in user app, scheduled, expired.
6. Add audit/history timeline for each offer.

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

Login:

- `merchant.owner@affario.local`
- `AffarioMerchant123!`

Verify:

- Offer cards show clear Arabic status labels.
- Draft offers show `مسودة`.
- Pending review offers show `بانتظار المراجعة` and remain locked.
- Rejected offers show `مرفوض` and preserve rejection reason.
- Approved future offers show `مجدول للنشر` when applicable.
- Approved active in-window offers show `نشط` when applicable.
- Approved past offers show `منتهي` when applicable.
- Unclear approved date logic shows `معتمد`.
- Edit page shows a status notice near the top.
- Rejected edit page still shows rejection reason.
- Save draft still works.
- Save draft with selected image still works.
- Submit for review still works.
- Existing image upload still works.
- Staff remains read-only.
- Mobile layout remains readable.

## Scope Compliance

- No Admin Panel files modified.
- No User App files modified.
- No backend files modified.
- No database schema or migration files modified.
- No packages added.
- No admin approve/reject behavior changed.
- No merchant submit-for-review behavior changed.
- No destructive command was used.

## Final Recommendation

Accept Sprint 6.2C after manual browser verification confirms status labels and helper notices match the offer lifecycle and date windows.
