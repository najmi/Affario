# Sprint 6.1B - Basic Create/Edit Draft Offer

## Overall status

PASS WITH MANUAL VERIFICATION REQUIRED

Implemented a focused Merchant Panel flow for merchant owners to create and edit draft offers using the existing backend APIs. This patch does not implement submit-for-review, image upload, branch management, admin UI, or any backend/database changes.

## Files changed

- `apps/merchant_panel/src/lib/api.ts`
- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/deals/new/page.tsx`
- `apps/merchant_panel/src/app/deals/[id]/edit/page.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1B_CREATE_EDIT_DRAFT_OFFER_REPORT.md`

## Implemented create/edit flow

- Dashboard offers section now has `إضافة عرض`.
- Each listed offer with an id now has `تعديل`.
- `/deals/new` opens the draft offer form.
- `/deals/[id]/edit` loads the selected offer and pre-fills the form.
- Create uses real `POST /merchant/offers`.
- Edit uses real `PATCH /merchant/offers/:id`.
- On success, the panel returns to `/dashboard`.
- The backend remains the source of truth for owner/staff permissions.

## APIs wired

Newly wired in this sprint:

- `GET /merchant/offers/:id`
- `POST /merchant/offers`
- `PATCH /merchant/offers/:id`
- `GET /categories`
- `GET /categories/:id/subcategories`

Reused from Sprint 6.1A:

- `GET /merchant/offers`
- `GET /merchant/branches`
- auth/session APIs

Explicitly not wired:

- `PATCH /merchant/offers/:id/submit`
- `PATCH /merchant/offers/:id/status`
- `POST /media/uploads`
- `PATCH /merchant/offers/:id/media`
- `POST /merchant/branches`
- `PATCH /merchant/branches/:id`
- `DELETE /merchant/branches/:id`

## POST /merchant/offers payload

The create form sends only non-empty supported DTO fields:

```json
{
  "title": "string",
  "description": "string optional",
  "categoryId": "uuid",
  "subcategoryId": "uuid optional",
  "branchId": "uuid optional",
  "scope": "store or branch",
  "discountType": "percentage, fixed_amount, or price_drop optional",
  "discountValue": 1,
  "displayDiscountLabel": "string optional",
  "priceBefore": 0,
  "priceAfter": 0,
  "startDate": "YYYY-MM-DD",
  "endDate": "YYYY-MM-DD",
  "terms": "string optional",
  "availabilityNote": "string optional"
}
```

## PATCH /merchant/offers/:id payload

The edit form currently sends the same shaped payload as create, with non-empty values only. This matches the backend `PartialOfferMutationDto` support while keeping the form simple and predictable.

## Fields included

- عنوان العرض
- وصف العرض
- التصنيف
- التصنيف الفرعي
- الفروع
- تاريخ البداية
- تاريخ النهاية
- نوع الخصم
- قيمة الخصم
- نص الخصم الظاهر
- السعر قبل الخصم
- السعر بعد الخصم
- الشروط أو الملاحظات
- ملاحظة التوفر

## Fields intentionally omitted

- Image upload fields: deferred to a later sprint.
- Submit-for-review/status controls: deferred to Sprint 6.1C.
- Admin review fields: not merchant panel scope.
- Branch create/edit/delete fields: not Sprint 6.1B scope.

## Categories and subcategories

- Categories load from `GET /categories`.
- Subcategories load from `GET /categories/:id/subcategories` whenever the selected category changes.
- Changing category clears the selected subcategory.
- If no categories exist, the form shows readable Arabic fallback text.

## Branch handling

Branch selection is included because the backend `OfferMutationDto` supports `branchId` and `scope`.

- Branches load from `GET /merchant/branches`.
- Empty branch selection creates a store-level offer with `scope: "store"`.
- Selecting a branch sends `branchId` and `scope: "branch"`.
- No branch mutation endpoints are called.

## Staff and permission errors

The UI does not bypass backend authorization. If a merchant staff account tries to create or edit and the backend rejects with `403`, the panel shows:

```text
ليس لديك صلاحية لتنفيذ هذا الإجراء
```

## Backend DTO assumptions

Backend DTOs were inspected read-only. `OfferMutationDto` supports the fields used in this form. `PartialOfferMutationDto` supports partial updates through the same field names.

## Packages added

None.

## Commands run

From `apps/merchant_panel`:

```powershell
npm.cmd run build
```

Result: PASS.

Scoped scans:

- Affario spelling scan: PASS.
- Forbidden submit/media/status endpoint scan: PASS.
- The only branch endpoint in touched API code is allowed `GET /merchant/branches`.

## Known limitations / TODOs

- Manual verification against the running backend is still required.
- Staff create/edit visibility is not hidden proactively; backend authorization remains the source of truth.
- The form returns to the dashboard after save rather than showing a dedicated offers page.
- Submit-for-review and image upload remain deferred.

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

- Owner login still works.
- Dashboard loads store, branches, and offers.
- Click `إضافة عرض`.
- Categories load from backend.
- Subcategories load after category selection if available.
- Branch selection appears from merchant branches.
- Owner can save a draft offer.
- New offer appears after returning/reloading dashboard.
- Click `تعديل` on an offer.
- Edit form loads and pre-fills supported fields.
- Owner can save changes.
- Changes persist after refresh/reload.
- Staff cannot bypass backend authorization.
- No submit-for-review or image upload controls are present.

## Scope compliance

- `apps/user_app` modified: NO
- `apps/admin_panel` modified: NO
- `backend` modified: NO
- `database` modified: NO
- Submit-for-review implemented: NO
- Image upload implemented: NO
- Branch create/edit/delete implemented: NO
- Packages added: NO
- Product spelling remains Affario: PASS

## Final recommendation

Proceed to manual verification. Accept Sprint 6.1B after owner create/edit draft offer succeeds against the local backend and Sprint 6.1A login/dashboard/logout behavior remains intact.

## Sprint 6.1B-Fix - Edit Persistence + Staff Read-Only

Status: PATCH APPLIED, MANUAL VERIFICATION REQUIRED

### Files changed

- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/lib/api.ts`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1B_CREATE_EDIT_DRAFT_OFFER_REPORT.md`

### Root cause

The form did not load the current merchant profile, so it could not distinguish merchant owner from merchant staff. Staff users could therefore change form fields locally even though the backend would reject saving.

For edit persistence, the form now explicitly preserves selected `subcategoryId`, `branchId`, and `scope` when building the save payload. The category change handler only clears `subcategoryId` when the category actually changes through form update, not during initial edit prefill.

Important backend response note: read-only inspection showed the current backend merchant `offerResponse` returns `branchId` and `scope`, but does not return `subcategoryId`. The frontend can send selected `subcategoryId` on create/edit, but edit prefill for an existing saved subcategory depends on the backend returning `subcategoryId` in `GET /merchant/offers/:id`.

### PATCH payload behavior after fix

`PATCH /merchant/offers/:id` sends:

- `subcategoryId` when a subcategory is selected.
- `branchId` when a branch is selected.
- `scope: "branch"` when `branchId` is selected.
- `scope: "store"` when no `branchId` is selected.

Empty optional fields are omitted rather than faked.

### Edit prefill behavior

Edit mode now pre-fills from the loaded offer:

- `categoryId`
- `subcategoryId` if present in backend response
- `branchId`
- `scope` is inferred on save from `branchId`

Subcategories load after `categoryId` is present. Category changes by user action clear the selected subcategory.

### Staff read-only behavior

The form now loads `/merchant/me` and treats the form as editable only when:

- `role === "merchant_owner"`, or
- `storeRole === "owner"`

Otherwise:

- all fields are disabled/read-only,
- the save button is hidden,
- the form shows `ليس لديك صلاحية تعديل العروض`,
- backend authorization remains unchanged as the source of truth.

### Behavior outside 6.1B

No behavior outside the create/edit draft offer flow was intentionally changed.

### Commands run

No build, lint, dev server, browser, backend, or test commands were run. Only scoped read-only inspection commands were used to review the attached request, current Merchant Panel files, and backend offer response shape. Manual verification is left to user.

### Manual verification steps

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

Verify:

- Owner can edit and save branch changes.
- Owner can edit and save subcategory changes if backend returns/supports `subcategoryId`.
- Staff can open the form but fields are disabled.
- Staff does not see an enabled save button.
- Staff sees `ليس لديك صلاحية تعديل العروض`.

### Scope confirmation

- `apps/user_app` modified: NO
- `apps/admin_panel` modified: NO
- `backend` modified: NO
- `database` modified: NO
- Submit-for-review added: NO
- Image upload added: NO
- Branch create/edit/delete added: NO

## Sprint 6.1B-Fix - Clear Branch When Scope Is Store

Status: PATCH APPLIED, MANUAL VERIFICATION REQUIRED

### Files changed

- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/lib/api.ts`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1B_CREATE_EDIT_DRAFT_OFFER_REPORT.md`

### Root cause

When the merchant changed an offer from branch-level to store-level, the form sent `scope: "store"` but omitted `branchId`. Omitting `branchId` left the previous backend value unchanged, creating an inconsistent saved result where `scope` was `store` but `branchId` still contained the old branch id.

### PATCH payload behavior after fix

When a specific branch is selected:

```json
{
  "scope": "branch",
  "branchId": "<selected branch id>"
}
```

When `جميع فروع المتجر` / store-level is selected:

```json
{
  "scope": "store",
  "branchId": null
}
```

This preserves branch-level offers and explicitly clears the old branch for store-level offers.

### Backend null support

Read-only backend DTO inspection shows `branchId` uses `@IsOptional()` with `@IsUUID()`. In `class-validator`, `@IsOptional()` allows `null`/`undefined` to skip the UUID validator. The backend update service passes `branchId` into Prisma, so `branchId: null` is the safest frontend-supported clearing behavior for the existing nullable branch relation.

### Behavior outside branch/scope handling

No behavior outside branch/scope payload handling was intentionally changed. Staff read-only behavior, owner create/edit behavior, subcategory handling, auth/session behavior, and dashboard behavior are preserved.

### Commands run

No build, lint, dev server, browser, backend, or test commands were run. Only scoped read-only inspection commands were used to inspect the current form/API files and backend DTO branchId handling. Manual verification is left to user.

### Manual verification steps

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

Verify:

- Selecting a specific branch saves `scope: "branch"` and the selected `branchId`.
- Selecting `جميع فروع المتجر` saves `scope: "store"` and clears `branchId`.
- Staff read-only behavior remains unchanged.
- No submit-for-review, image upload, or branch mutation UI/API was added.

### Scope confirmation

- `apps/user_app` modified: NO
- `apps/admin_panel` modified: NO
- `backend` modified: NO
- `database` modified: NO
