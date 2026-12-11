# Sprint 6.1D-Fix - Subcategory Persistence + Operational Dashboard UX

## Overall status

PARTIAL PASS WITH BACKEND SCHEMA LIMITATION

The Merchant Panel dashboard was updated to prioritize operational offer work near the top, with mobile-friendly offer cards and quick actions. Subcategory persistence was inspected end to end; the current backend Prisma `Deal` model does not include `subcategoryId`, so true persistence/display cannot be completed without a database schema/migration change, which is forbidden in this sprint.

## Files changed

- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1D_FIX_SUBCATEGORY_DASHBOARD_UX_REPORT.md`

## Root cause of subcategory issue

Manual verification showed subcategory was not reliably saved/displayed after create/edit and reopen.

Inspection found:

- Merchant Panel sends `subcategoryId` when selected.
- Backend DTO accepts `subcategoryId`.
- Backend validation checks that the subcategory belongs to the selected category.
- Current Prisma `Deal` model does not contain a `subcategoryId` field.
- Merchant backend `offerResponse` therefore cannot return `subcategoryId` from stored `Deal` data.

Because database schema/migrations are forbidden in this sprint, backend persistence cannot be fixed here.

## Backend response mapping

Backend response mapping was not changed.

Reason: the current Prisma `Deal` model does not expose `deal.subcategoryId`, so adding it to merchant response mapping would not compile without schema changes.

## Backend storage status

The backend does not currently store `subcategoryId` on `Deal` according to `backend/prisma/schema.prisma`.

## Merchant offer responses with subcategoryId

None were added in this sprint because the field is not available on the current Prisma `Deal` model.

## Form prefill behavior

The existing Merchant Panel form still pre-fills `subcategoryId` if a future backend response provides it:

- `offerToForm()` reads `offer.subcategoryId`.
- Subcategories load from the effective category.
- Sprint 6.1D-A category restriction remains in place.

The missing piece is backend persistence/response support.

## Dashboard UX changes

The dashboard is now more operational:

- Quick offer management card moved to the top.
- `إضافة عرض` is visible near the top.
- Quick links/counters added for:
  - `العروض المسودة`
  - `بانتظار المراجعة`
  - `العروض المرفوضة`
- Offers section now appears above store summary and branches.
- Store summary is compact.
- Branches remain visible but lower priority.

## Offer section changes

Offer rows were changed into more action-oriented cards:

- title is primary,
- status badge stays visible,
- date/discount details remain visible,
- `تعديل` appears only for editable owner offers,
- `إرسال للمراجعة` appears only for submittable owner offers,
- locked submitted offers show clear helper text.

## Quick actions

Quick actions are simple anchor links/buttons:

- `إضافة عرض` navigates to `/deals/new`.
- status quick links jump to the offers section.
- counters are computed from loaded offers.

No filtering or analytics behavior was added.

## Mobile responsiveness

Small CSS additions make the dashboard practical on smartphone-width screens:

- quick actions stack vertically,
- offer cards stack in one column,
- action buttons become full-width through existing mobile button rules,
- long offer titles wrap safely,
- no intentional horizontal scrolling was introduced,
- RTL layout is preserved.

## Staff/read-only behavior

Staff restrictions are preserved:

- staff do not see enabled add/edit/submit actions from dashboard owner controls,
- edit forms remain read-only for staff.

## Pending review lock behavior

Pending-review lock behavior is preserved:

- `pending_review` offers are not editable,
- submit button is hidden for submitted offers,
- direct edit URL remains read-only for locked offers.

## Commands run

No build, lint, dev server, browser, backend, or test commands were run. Only scoped read-only inspection commands were used to inspect the attached request, current Merchant Panel files, and backend Prisma/merchant offer mapping. Manual verification is left to user.

## Known limitations / TODOs

- A backend/database sprint is needed to add `subcategoryId` to the `Deal` model and database table if product requirements require persisted subcategory selection.
- After schema support exists, merchant create/update should persist `subcategoryId`, and merchant offer list/detail responses should return it.
- Dashboard quick links jump to the offers section but do not filter the list yet.

## Manual verification steps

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

```text
http://localhost:3001
```

Verify:

- Dashboard opens.
- `إضافة عرض` appears near the top.
- Offers section appears before store summary/branches.
- Offer cards are easier to operate.
- Mobile width stacks quick actions and offer buttons cleanly.
- Owner create/edit/submit still works.
- Staff remains read-only.
- Pending-review offers remain locked.
- Branch selection/clearing remains intact.

## Scope compliance

- `apps/user_app` modified: NO
- `apps/admin_panel` modified: NO
- Database schema/migrations modified: NO
- Image upload added: NO
- Admin review UI added: NO
- Analytics/charts added: NO
- Packages added: NO
- Product spelling remains Affario: PASS

## Final recommendation

Accept the operational dashboard UX improvement after manual verification. Schedule a backend/database patch for real subcategory persistence because the current `Deal` model does not store `subcategoryId`.
