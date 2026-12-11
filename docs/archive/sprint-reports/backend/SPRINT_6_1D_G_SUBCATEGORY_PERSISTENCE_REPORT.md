# Sprint 6.1D-G — Persist Offer Subcategory in Backend/Database

## Overall Status

PASS pending manual migration and browser verification.

This patch adds focused backend/database persistence for merchant offer `subcategoryId`. It does not modify the Merchant Panel, user app, admin panel, auth/session behavior, submit-for-review behavior, image upload, or admin review UI.

## Files Changed

- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20260629120000_add_deal_subcategory_id/migration.sql`
- `backend/src/merchant/merchant-api.service.ts`
- `docs/archive/sprint-reports/backend/SPRINT_6_1D_G_SUBCATEGORY_PERSISTENCE_REPORT.md`

## Prisma Schema Change

The `Deal` model now has:

- nullable `subcategoryId`
- relation to the existing `Subcategory` model
- index on `subcategoryId`

The `Subcategory` model now exposes the reverse `deals` relation.

Existing deals remain valid because `subcategoryId` is nullable.

## Migration Created

Migration path:

`backend/prisma/migrations/20260629120000_add_deal_subcategory_id/migration.sql`

Migration behavior:

- Adds nullable `deals.subcategory_id`
- Adds foreign key to `subcategories.id`
- Uses `ON DELETE SET NULL`
- Adds an index on `deals.subcategory_id`

No destructive SQL is included.

## Exact Migration Command for User

From `backend/`:

```powershell
npx prisma migrate dev
npx prisma generate
```

Do not reset or drop the database.

## Commands Run by Codex

No Prisma migration, Prisma generate, backend build, backend lint, backend tests, dev server, frontend tests, or browser verification commands were run.

Only scoped read-only inspection/search commands were run to inspect the existing schema/service code and confirm the generated SQL did not include destructive statements.

## Create Behavior

`POST /merchant/offers` now writes:

- `subcategoryId: body.subcategoryId ?? null`

If no subcategory is provided, the deal is created with `subcategoryId = null`.

## Patch Behavior

`PATCH /merchant/offers/:id` now supports subcategory persistence:

- If `subcategoryId` is provided, it updates the stored deal subcategory.
- If `subcategoryId` is omitted and `categoryId` is unchanged, the existing subcategory remains unchanged.
- If `categoryId` changes and `subcategoryId` is omitted, the old subcategory is cleared to avoid keeping an incompatible stale subcategory.

Branch selection and branch clearing behavior were not changed.

## Merchant Offer Responses

`subcategoryId` is now returned by the merchant offer response mapper used by:

- `GET /merchant/offers`
- `GET /merchant/offers/:id`
- `POST /merchant/offers`
- `PATCH /merchant/offers/:id`

This allows the Merchant Panel edit form to receive the persisted subcategory when reopening an offer.

## Validation Behavior

Existing validation is preserved:

- category must exist and be active
- branch must belong to the merchant store
- dates and discount rules remain unchanged

Subcategory validation remains in the existing merchant offer validation path:

- If `subcategoryId` is provided, it must belong to the effective category.
- Effective category is the request `categoryId` when supplied, otherwise the existing offer category during patch.
- Invalid category/subcategory combinations are rejected with:
  `التصنيف الفرعي لا يتبع التصنيف الرئيسي المحدد.`

No random/default subcategory is assigned.

## Old Offers Without Subcategory

Old offers continue to work with `subcategoryId = null`.

## Preserved Behavior

- Owner create/edit draft or rejected offers remains on the same service path.
- Owner submit-for-review behavior was not changed.
- Pending review offers remain locked by the existing status check.
- Staff read-only behavior was not changed.
- Merchant Panel category restriction behavior was not modified.

## Known Limitations / TODOs

- Public and admin offer responses still have their existing broader subcategory behavior/placeholders unless a later sprint expands that surface.
- Store-category backend enforcement remains out of scope for this patch, as requested.

## Manual Verification Steps

Start backend:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\backend"
npx prisma migrate dev
npx prisma generate
npm.cmd run start:dev
```

Start Merchant Panel:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\merchant_panel"
$env:NEXT_PUBLIC_AFFARIO_API_BASE_URL="http://localhost:3000"
npm.cmd run dev -- -p 3001
```

Manual acceptance checks:

- Owner login still works.
- Dashboard still loads.
- Owner can create a draft offer with a selected subcategory.
- Reopening the created offer pre-fills the saved subcategory.
- Owner can edit the subcategory and save.
- Reopening the edited offer shows the updated subcategory.
- Creating/editing an offer without subcategory still works if allowed.
- Invalid subcategory/category combination is rejected.
- Owner can still submit valid draft/rejected offers for review.
- Pending review offers remain read-only/locked.
- Staff remains read-only.
- Branch behavior remains intact.

## Scope Compliance

Confirmed not modified:

- `apps/user_app`
- `apps/admin_panel`
- `apps/merchant_panel`

No destructive database command was used. No backend server, frontend server, browser verification, build, lint, or test suite was run by Codex.

## Final Recommendation

ACCEPT Sprint 6.1D-G after the manual migration and browser verification confirm `subcategoryId` persists on create/edit and is returned when reopening merchant offers.
