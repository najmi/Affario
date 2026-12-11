# Sprint 7.25 Fix 5 - Discount Type Save and Display Consistency

## Overall Status

PASS WITH EXISTING E2E GAPS. The discount-type save and display regression is fixed and its focused merchant ownership E2E scenario passes. The complete backend E2E suite still has two unrelated state-sensitive failures in public-home fixture setup and OTP rate-limit setup.

## Files Changed

- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/lib/api.ts`
- `backend/src/merchant/merchant-api.service.ts`
- `backend/tests/e2e/app.e2e-spec.ts`

No schema, migration, dependency, image-upload, offer-lifecycle, filter, sorting, or branch changes were made.

## Root Cause

The merchant form omitted fields irrelevant to the newly selected discount type. On update, omitted fields were `undefined`, so Prisma retained their previous database values. This allowed a prior fixed discount value to remain after switching an offer to `price_drop`.

The dashboard also checked `discountValue` before handling `price_drop`, even though price-drop offers are represented by `priceBefore` and `priceAfter`.

## Fix Applied

- The frontend payload type now permits explicit `null` values for discount fields that must be cleared.
- Saving a percentage offer sends its percentage value and clears price-drop fields.
- Saving a fixed-amount offer sends its fixed value and clears label and price-drop fields.
- Saving a price-drop offer sends `discountValue: null`, `displayDiscountLabel: null`, and the selected `priceBefore` / `priceAfter` values.
- The backend now preserves an explicit `null` as a Prisma `null`, while still treating omitted values as unchanged.
- Price-order validation runs only when both prices are numeric, allowing intentional null clears for other discount types.
- Dashboard readiness and display logic now handle `price_drop` first. A complete example displays as `من 200 إلى 150`; incomplete price data displays a specific missing-price message rather than the generic discount fallback.

## Audited Fields

- `discountType`
- `discountValue`
- `displayDiscountLabel`
- `priceBefore`
- `priceAfter`

## Regression Coverage

The merchant E2E scenario now verifies these transitions on the same offer:

1. `price_drop` saves `priceBefore: 200`, `priceAfter: 150`, and `discountValue: null`.
2. Switching to `fixed_amount` saves `discountValue: 100` and clears both price fields.
3. Switching back to `price_drop` clears the stale fixed amount and restores only the before/after prices.

## Verification

| Command | Result |
| --- | --- |
| `backend: npm.cmd run build` | PASS |
| `backend: npm.cmd run test` | PASS - 4 suites, 7 tests |
| `backend: npm.cmd run test:e2e` | FAIL - 10 passed, 2 unrelated failures: public-home fixture and OTP rate-limit setup |
| `backend: npx.cmd jest --config ./tests/jest-e2e.json -t "supports merchant profile, branches, offers, and ownership boundaries"` | PASS - includes the new discount-transition coverage |
| `apps/merchant_panel: npm.cmd run build` | PASS |
| `node scripts/check-panel-text-corruption.js` | PASS |

## Manual QA

1. Edit an offer, select `تخفيض السعر`, enter 200 and 150, and save. The dashboard should show `من 200 إلى 150`.
2. Change the same offer to `قيمة ثابتة`, enter 100, and save. The price-before and price-after values should no longer be retained.
3. Change it back to `تخفيض السعر`, enter 200 and 150, and save. The response should contain `discountValue: null` and the dashboard should show the before/after price summary.
4. Try an invalid price drop where the after price is equal to or greater than the before price; the form should block saving.
5. Confirm percentage and fixed-amount offers retain their existing validation and dashboard display.

## Scope Compliance

- No database schema or migration changes.
- No user-app or admin-panel changes.
- No image upload, submit-for-review, branch, auth/session, or unrelated dashboard behavior changes.
- No packages added.
- No commit, merge, or tag created.
- Product spelling remains Affario.
