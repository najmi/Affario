# Sprint 6.1D-Fix-Polish — Dashboard Offer Status Filters

## Overall Status

PASS pending manual browser verification.

This patch turns the dashboard offer status quick buttons into real local filters over the already-loaded merchant offers. It does not add backend calls, new permissions, new APIs, submit-for-review expansion, image upload, or branch management.

## Files Changed

- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1D_FIX_POLISH_FILTERS_REPORT.md`

## Filter Behavior Implemented

The dashboard now keeps a local `activeFilter` state and filters `state.offers` without refetching from the backend.

Implemented filters:

- `كل العروض`
- `المسودة`
- `بانتظار المراجعة`
- `المرفوضة`

Each filter shows a count calculated from the loaded offers. The selected filter uses an `active-filter` style so the active state is visually clear.

## Status Matching

The filter helpers support backend status values and Arabic fallback labels:

- Draft: `draft`, `مسودة`
- Pending review: `pending_review`, `pending`, `بانتظار المراجعة`
- Rejected: `rejected`, `مرفوض`, `مرفوضة`

## Offers Section Behavior

The offers section title and helper text now reflect the selected filter.

If a selected filter has no offers, the section shows:

- `لا توجد عروض ضمن هذا الفلتر حالياً`

The owner action rules are preserved:

- `تعديل` appears only for editable owner offers.
- `إرسال للمراجعة` appears only for submittable owner offers.
- Pending review offers remain locked from editing.
- Merchant staff remains read-only because mutation actions still depend on owner permission.

## Add Offer Button

The duplicate add-offer entry was avoided. The dashboard keeps one primary `إضافة عرض` action in the quick actions area for merchant owners only.

## Mobile Responsiveness

The filters use the existing responsive quick-actions layout. On smaller screens, the existing CSS stacks quick actions vertically and makes buttons full width. A small `filter-button` style was added for tap-friendly height, and `active-filter` was added for selected state.

## Arabic Text

The dashboard file was rewritten with real UTF-8 Arabic strings. No escaped Arabic labels, visible mojibake markers, or incorrect product spelling were introduced.

## Commands Run

No build, lint, dev-server, backend, or browser verification commands were run.

Scoped read-only file inspection and text searches were used to inspect the dashboard/CSS and confirm no visible mojibake markers remained in the dashboard source. Manual verification is left to the user, per sprint instructions.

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

Manual checks:

- Owner login still works.
- Dashboard still loads.
- The offer quick buttons show counts.
- Clicking `كل العروض`, `المسودة`, `بانتظار المراجعة`, and `المرفوضة` changes the visible offers list.
- Active filter is visually clear.
- Staff read-only behavior remains unchanged.
- Pending review offers remain locked from editing.
- No create/edit submit expansion, image upload, branch create/edit/delete, admin UI, or new backend behavior was added.

## Scope Compliance

Confirmed not modified by this patch:

- `apps/user_app`
- `apps/admin_panel`
- `backend`
- `database`

No database schema or migration changes were made.

## Known Gaps

No new functional gaps were introduced. This remains a local dashboard filtering polish only.

## Final Recommendation

ACCEPT Sprint 6.1D-Fix-Polish after manual browser verification confirms the dashboard filters update the visible offer list and owner/staff action rules remain intact.
