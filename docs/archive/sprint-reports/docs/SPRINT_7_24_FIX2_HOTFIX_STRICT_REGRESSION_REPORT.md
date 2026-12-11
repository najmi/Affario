# Sprint 7.24-Fix2-Hotfix Strict Regression Report

## 1. Overall status
Hotfix completed. Admin Arabic question-mark corruption is fixed in the recently touched admin files, merchant sidebar is simplified, the add-offer action is structurally separated from filters, and merchant offer status counts now use normalized backend status/date logic.

## 2. Files changed
- `apps/admin_panel/src/components/AdminLayout.tsx`
- `apps/admin_panel/src/components/UnsupportedAdminSection.tsx`
- `apps/admin_panel/src/app/dashboard/page.tsx`
- `apps/admin_panel/src/app/stores/page.tsx`
- `apps/admin_panel/src/app/taxonomy/page.tsx`
- `apps/admin_panel/src/app/analytics/page.tsx`
- `apps/admin_panel/src/app/reports/page.tsx`
- `apps/admin_panel/src/app/seasons/page.tsx`
- `apps/admin_panel/src/app/placements/page.tsx`
- `apps/admin_panel/src/app/admin-users/page.tsx`
- `apps/admin_panel/src/app/audit-log/page.tsx`
- `apps/merchant_panel/src/components/MerchantLayout.tsx`
- `apps/merchant_panel/src/lib/api.ts`
- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/store-profile/page.tsx`
- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `scripts/check-panel-text-corruption.js`
- `docs/archive/sprint-reports/docs/SPRINT_7_24_FIX2_HOTFIX_STRICT_REGRESSION_REPORT.md`

## 3. Root cause of Admin question marks/mojibake
Arabic strings were written through a PowerShell/Python heredoc path that did not preserve UTF-8 Arabic characters. The source files contained literal `????`, so the browser rendered question marks. This was not a CSS/font problem and not an API problem.

## 4. Exact files where corrupted text was found
Literal question marks were found in the recently touched admin files:
- `AdminLayout.tsx`
- `dashboard/page.tsx`
- `stores/page.tsx`
- `taxonomy/page.tsx`
- `analytics/page.tsx`
- `reports/page.tsx`
- `seasons/page.tsx`
- `placements/page.tsx`
- `admin-users/page.tsx`
- `audit-log/page.tsx`

The same write-path corruption was also found in merchant files touched by the previous sprint: `OfferDraftForm.tsx`, `store-profile/page.tsx`, and `merchant_panel/src/lib/api.ts`.

## 5. How Arabic text was restored
Corrupted files were restored with direct UTF-8 patches or ASCII-only script writes using Unicode escapes. No Arabic was replaced with English.

## 6. UTF-8 confirmation
All changed source files are read and built as UTF-8 by Next/Node. The new corruption scan reads files with `utf8` and passes.

## 7. Text corruption scan command
`node scripts/check-panel-text-corruption.js`

## 8. Text corruption scan result
PASS: `Panel text corruption scan passed.`

## 9. Merchant sidebar change summary
Visible merchant navigation now shows only:
- `الرئيسية`
- `بيانات المتجر`
- `تسجيل الخروج`

## 10. Removed sidebar phrase confirmation
`إرسال البيانات` no longer appears in `MerchantLayout.tsx`. It only remains inside the `/intake` page success message, not in the visible sidebar.

## 11. Offer toolbar layout fix summary
The add-offer action now sits in `offers-toolbar-header` as its own primary action slot. Filters render in a separate `filters-only-row` below.

## 12. Add-offer separation explanation
`إضافة عرض` is no longer inside the same flex group as the filter chips. Desktop shows a header/action row plus a distinct filter row; mobile stacks the primary action full-width above filters.

## 13. Offer filter counts root cause
Counts depended on `offerDisplayGroupKey`, which compared localized Arabic display labels. After label changes/corruption, statuses no longer matched and all status counts could become zero.

## 14. Status mapping before/after
Before: UI group mapping compared translated labels.

After: mapping uses normalized backend status plus dates:
- `draft`, `needs_edit` -> draft bucket
- `pending_review`, `pending` -> pending bucket
- `rejected` -> rejected bucket
- `approved` or future active/published -> scheduled bucket
- current `active`/`published` -> active bucket
- explicit `expired` or past `endDate` -> expired bucket

## 15. Count verification
Self-check command ran with sample offers: draft, pending_review, rejected, published future, published past.

Result:
`{"all":5,"draft":1,"pending":1,"rejected":1,"scheduled":0,"active":1,"expired":1,"other":0}`

## 16. Commands run and results
- `node scripts/check-panel-text-corruption.js`: PASS
- `npm.cmd run build` in `apps/admin_panel`: PASS
- `npm.cmd run build` in `apps/merchant_panel`: PASS
- count mapping self-check with Node sample input: PASS

## 17. Known limitations
This hotfix intentionally does not implement Admin branch management. Some older non-hotfix merchant text may still be legacy mojibake if it does not match the scan’s blocking patterns, but the specific regressions and recently introduced question-mark corruption are fixed.

## 18. Manual QA checklist
Admin:
1. Start backend and admin panel.
2. Login as admin.
3. Open dashboard and verify no `????`, `Ã˜`, `Ã™`, or replacement characters are visible.
4. Verify sidebar Arabic is clean.
5. Open every sidebar item and verify placeholder Arabic is clean.
6. Confirm role switcher is not visible.

Merchant:
1. Start merchant panel.
2. Login as merchant.
3. Confirm `إرسال البيانات` is not visible in sidebar.
4. Confirm dashboard and store data are accessible.
5. Confirm `إضافة عرض` is separated from filters.
6. Confirm `الكل` equals total visible offers.
7. Click each filter and confirm visible list count matches the displayed filter count.
8. Confirm create offer and submit for review still work.

## 19. Final recommendation
Proceed to focused manual QA for the four hotfix regressions only. Defer Admin branch management to the next sprint as requested.
