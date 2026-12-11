# Sprint 6.1D-A - Restrict Offer Form Category to Store Category

## Overall status

PATCH APPLIED, MANUAL VERIFICATION REQUIRED

Implemented Merchant Panel UI-only category restriction for offer create/edit. When the merchant store category is available, the offer form fixes the main category to the store category and only loads subcategories for that category.

## Files changed

- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1D_CATEGORY_RESTRICTION_REPORT.md`

## Store category availability

Store category/categoryId is available from current merchant APIs.

Source used:

- `GET /merchant/store` via `merchantApi.store(token)`
- fallback: `GET /merchant/me` assigned `store.categoryId`

Read-only backend inspection confirmed `storeResponse` includes:

```ts
categoryId: store.categoryId
```

## Main category field behavior

When store category is available:

- The main category field is no longer a free category dropdown.
- It is displayed as a disabled/read-only input.
- The display text uses the matching category name from `GET /categories` when available.
- The create/edit payload uses the store `categoryId`.
- Merchant cannot choose unrelated categories from the UI.

When store category is missing:

- The previous category dropdown remains available to avoid breaking create/edit.
- The form shows: `لم يتم تحديد فئة المتجر، يرجى اختيار التصنيف بعناية.`

## Subcategory loading

When store category is available:

- Subcategories load from `GET /categories/:storeCategoryId/subcategories`.
- Merchant can only choose subcategories belonging to the store category.

When store category is missing:

- Subcategories continue to load from the selected fallback category.

## Existing offer category mismatch

If editing an existing offer and its category does not match the store category:

- The form does not silently change the offer category.
- The form shows: `تصنيف هذا العرض لا يطابق فئة المتجر.`
- The form is read-only to avoid corrupting data or saving an unexpected category change.

## Payload behavior

Create/edit payload behavior changed only for `categoryId`:

- If store category is known and the offer is not a mismatch case, payload `categoryId` is the store category id.
- If store category is missing, payload `categoryId` remains the selected fallback category.
- Branch behavior from Sprint 6.1B remains unchanged, including `branchId: null` for store-level offers.
- Subcategory behavior remains unchanged except that options are now restricted to the effective main category.

## Preserved behavior

- Owner create/edit draft/rejected offers: preserved.
- Staff read-only behavior: preserved.
- `pending_review` locked behavior: preserved.
- Submit-for-review behavior: preserved.
- Branch selection behavior: preserved.

## Backend validation

Read-only backend inspection found current backend offer validation checks:

- category exists and is active,
- subcategory belongs to the selected category,
- branch belongs to the merchant store.

It does not currently enforce that an offer category matches the store category. This sprint intentionally implements UI restriction only and does not modify backend/database.

## Commands run

No build, lint, dev server, browser, backend, or test commands were run. Only scoped read-only inspection commands were used to inspect the attached request, current Merchant Panel form, and backend merchant store/category response behavior. Manual verification is left to user.

## Known limitations / TODOs

- Backend should enforce offer category ownership/category rules in a future backend sprint.
- Existing offers with mismatched categories are shown read-only in the Merchant Panel until corrected through an approved backend/admin path.
- Backend merchant offer response still has the known limitation that it does not return `subcategoryId`, so edit prefill for saved subcategory remains limited.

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

- Owner can open create offer form.
- Main category is fixed/read-only when store category exists.
- Merchant cannot choose unrelated categories.
- Subcategories load only for the store category.
- Create draft offer still works.
- Create payload uses the store category id.
- Owner can open edit form for draft/rejected offer.
- Edit still works for matching category offers.
- Staff read-only behavior still works.
- `pending_review` locked behavior still works.
- Submit-for-review behavior still works.
- Branch behavior remains intact.

## Scope compliance

- `apps/user_app` modified: NO
- `apps/admin_panel` modified: NO
- `backend` modified: NO
- `database` modified: NO
- Backend validation added: NO
- Image upload added: NO
- Admin review UI added: NO
- Packages added: NO
- Product spelling remains Affario: PASS

## Final recommendation

Proceed to manual verification. Accept Sprint 6.1D-A after the Merchant Panel offer form fixes the main category to the merchant store category and restricts subcategories accordingly.
