# Sprint 6.1D-B — Backend Validate Offer Category Against Store Category

## Overall Status

PASS pending manual backend/app verification.

This patch adds backend data-integrity validation so merchant offers cannot be created or updated into a category outside the merchant store's approved category.

## Files Changed

- `backend/src/merchant/merchant-api.service.ts`
- `docs/archive/sprint-reports/backend/SPRINT_6_1D_B_STORE_CATEGORY_VALIDATION_REPORT.md`

## Where Validation Was Added

Store-category validation was added in `MerchantApiService` for:

- `POST /merchant/offers`
- `PATCH /merchant/offers/:id`

The new helper is:

- `assertOfferCategoryMatchesStore(categoryId, storeId, mismatchMessage)`

It loads the merchant store category and compares it to the requested offer `categoryId`.

## Exact Validation Rule

An offer category must match the assigned merchant store category:

- `request.categoryId === store.categoryId`

The backend does not silently change the request category, assign a default category, or backfill old data.

## Create Flow

On create:

1. Load the merchant assignment.
2. Validate `body.categoryId` against the assigned store's `categoryId`.
3. Continue through existing offer validation:
   - category exists and is active
   - subcategory belongs to category
   - branch belongs to merchant store
   - date and discount validation
4. Create the draft offer.

Mismatch error:

- Status style: existing `BadRequestException`
- Message: `لا يمكن إنشاء عرض خارج فئة المتجر.`

If the store has no category:

- Status style: existing `BadRequestException`
- Message: `لا يمكن إنشاء عرض قبل تحديد فئة المتجر.`

## Patch / Update Flow

On update:

1. Load the existing owned offer.
2. Preserve the existing draft/rejected edit lock.
3. If `categoryId` is included in the PATCH payload, validate it against the assigned store's `categoryId`.
4. If `categoryId` is omitted, do not force or alter the existing category.
5. Continue through existing effective-input validation.

Mismatch error:

- Status style: existing `BadRequestException`
- Message: `لا يمكن تعديل العرض إلى فئة لا تتبع المتجر.`

## Subcategory Validation Interaction

Sprint 6.1D-G subcategory persistence is preserved.

After store-category validation:

- If `subcategoryId` is provided, it must still belong to the effective category.
- Effective category remains:
  - request `categoryId` when provided
  - existing offer `categoryId` when category is omitted during patch
- Invalid subcategory/category combinations still use:
  `التصنيف الفرعي لا يتبع التصنيف الرئيسي المحدد.`

If category changes and subcategory is omitted, the existing Sprint 6.1D-G behavior remains: stale subcategory is cleared.

## Existing Mismatched Offers

This patch does not backfill, rewrite, or silently fix old data.

If an existing mismatched offer exists:

- PATCH without `categoryId` does not newly fail just because of the old mismatch.
- PATCH with a mismatched `categoryId` is rejected.

## Branch Validation / Clearing

Branch behavior was not changed.

Existing validation still ensures branch IDs belong to the merchant store. Existing branch clearing behavior remains on the same update path.

## Preserved Behavior

- Owner create/edit remains allowed when category matches store category.
- Owner submit-for-review behavior was not changed.
- Pending review offers remain locked by the existing status guard.
- Staff read-only behavior was not changed.
- Dashboard filters were not changed.
- Merchant Panel category/subcategory UI behavior was not changed.

## UX/Product Opportunities

- Consider validating category/store consistency again at submit-for-review time as a safety net.
- Consider adding an admin report or flag for any existing legacy offers whose category does not match the store category.
- Consider adding clearer Merchant Panel helper text explaining that offers must match the store category.
- If future stores can belong to multiple categories, this validation should compare against an approved store-category set instead of a single `store.categoryId`.

## Commands Run

No build, lint, test, dev-server, Prisma migrate, Prisma reset, frontend, browser, or backend verification commands were run.

Only scoped read-only inspection/search commands were run to inspect the merchant offer service and schema context. Manual verification is left to the user.

## Known Limitations / TODOs

- Submit-for-review safety validation is documented as a product opportunity, not implemented in this sprint.
- Multi-category store support is not implemented.
- Legacy mismatched data is not backfilled or changed.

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

```text
http://localhost:3001
```

Manual acceptance checks:

- Backend starts.
- Owner login still works.
- Dashboard still loads.
- Owner can create a draft offer when `categoryId` matches `store.categoryId`.
- Owner can edit a draft/rejected offer when `categoryId` matches `store.categoryId`.
- Subcategory persistence still works after create/edit/reopen.
- Backend rejects `POST /merchant/offers` if `categoryId` does not match merchant store category.
- Backend rejects `PATCH /merchant/offers/:id` if `categoryId` is changed outside the store category.
- Invalid subcategory/category combination is still rejected.
- Branch validation still works.
- Branch clearing still works.
- Owner can still submit valid draft/rejected offers for review.
- Pending review offers remain read-only/locked.
- Staff remains read-only.

## Scope Compliance

Confirmed not modified by this patch:

- `apps/user_app`
- `apps/admin_panel`
- `apps/merchant_panel`
- database schema/migrations

No destructive command was used.

## Final Recommendation

ACCEPT Sprint 6.1D-B after manual verification confirms matching-category offers still create/update and mismatched categories are rejected by the backend.
