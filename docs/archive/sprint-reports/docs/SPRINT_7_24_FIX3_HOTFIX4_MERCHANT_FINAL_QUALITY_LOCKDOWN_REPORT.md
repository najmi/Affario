# Sprint 7.24-Fix3-Hotfix4 — Merchant Panel Final Quality Lockdown

## 1. Overall Status

PASS for the focused code patch and automated checks run in Codex.

This sprint addressed the remaining Merchant Panel quality issues without changing the User App, Admin Panel, database schema, or merchant publishing rules.

## 2. Files Changed

- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/page.tsx`
- `apps/merchant_panel/src/app/store-profile/page.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/lib/api.ts`
- `backend/src/merchant/merchant-api.controller.ts`
- `backend/src/merchant/merchant-api.service.ts`
- `scripts/check-panel-text-corruption.js`
- `docs/archive/sprint-reports/docs/SPRINT_7_24_FIX3_HOTFIX4_MERCHANT_FINAL_QUALITY_LOCKDOWN_REPORT.md`

## 3. Dashboard Corruption Source

The source scan found no remaining hardcoded mojibake in `apps/merchant_panel/src`, `backend/src/merchant`, or `backend/prisma/seed.ts`.

Important note: PowerShell output can render valid UTF-8 Arabic as mojibake. Source code checks confirmed the Merchant Panel files contain valid Arabic codepoints. If the browser still shows corrupted offer/store names after this patch, the likely source is existing local database rows rather than frontend literals or seed source.

## 4. Offer Card Corruption Source

Offer card display mappings now use clean Arabic labels from stable status/scope/discount keys. The scan did not find remaining source mojibake in offer card mappings.

Corrected/verified display examples:

- `مسودة`
- `بانتظار المراجعة`
- `مرفوض`
- `منتهي`
- `على مستوى المتجر`
- `على مستوى الفرع`
- `كل الفروع`
- `فئة محددة`
- `فئة فرعية محددة`
- `نسبة الخصم`
- `قيمة الخصم`
- `تخفيض سعر`

## 5. Frontend/Backend/Seed/DB Finding

- Frontend source: clean after scan.
- Backend merchant source: clean after expanded scan.
- Seed source: clean after expanded scan.
- Existing DB rows: not modified. If manual QA still shows corrupted names/descriptions from API data, use a targeted, non-destructive SQL update for the affected demo rows instead of resetting the database.

Suggested DB check:

```sql
select id, title, description
from deals
where title like '%Ø%' or title like '%Ù%' or description like '%Ø%' or description like '%Ù%';
```

## 6. Dashboard Cleanup Summary

Dashboard contact values now render phone/email-like fields LTR where displayed. Offer mappings remain based on enum/status keys rather than localized labels.

## 7. Offer Card Cleanup Summary

Offer card labels, scope fallback, category/subcategory fallback, discount summaries, readiness messages, and status notices use clean Arabic labels and stable logic keys.

## 8. API/Seed/DB Repair Summary

No seed or backend text repair was required by source scan. No destructive DB reset was run.

## 9. Text Scan

Command:

```powershell
node scripts/check-panel-text-corruption.js
```

Result: PASS.

The scanner now covers:

- `apps/admin_panel/src`
- `apps/merchant_panel/src`
- `backend/src/merchant`
- `backend/prisma/seed.ts`

It supports both directory and single-file roots and catches the known mojibake/question-mark patterns.

## 10. Post-Review Locked-State Action Fix

`OfferDraftForm` now shows a compact locked-state card near the top/action context for pending/review-locked offers:

- explains that the offer is under review and not editable
- tells the merchant Affario will review it
- includes visible actions:
  - `العودة إلى قائمة العروض`
  - `العودة للرئيسية`

## 11. Copy-As-New Fix Summary

Copy-as-new continues to copy safe draft fields from the expired offer into local draft state.

If an old image reference cannot be safely relinked, the form now keeps the copied offer data and shows a clear Arabic image note instead of silently failing the save.

## 12. Copied vs Cleared Fields

Copied:

- title
- description
- category/subcategory
- branch/scope through branchId when available
- discount type/value
- display discount label
- price before/after
- terms
- availability note
- image reference when safely linkable

Intentionally cleared:

- start date
- end date
- original offer id
- review/publication status
- admin review fields

## 13. Branch Focus/Highlight

Inline branch edit now:

- scrolls the opened inline form into view
- focuses the first editable field
- highlights the edited branch card
- shows `قيد التعديل`

## 14. Branch Validation/Payload/Session Fix

Root cause for valid branch save failures:

The frontend was sending `status: "active"` in create/update branch payloads, but the backend branch DTO does not accept `status`. With whitelist validation, this could produce a 400 even when visible fields were filled.

Fix:

- removed `status` from `BranchPayload`
- stopped sending `status` on create/update
- kept status changes in dedicated deactivate/reactivate endpoints
- mapped 400/409 branch save errors to specific inline branch form messages
- kept session-expired messaging only for actual unauthorized errors

## 15. Branch Reactivation

Implemented minimal owner-only reactivation:

- `PATCH /merchant/branches/:id/activate`
- same merchant ownership check as deactivate
- updates branch status to `active`
- records `branch_activated`

Inactive branches now show `إعادة تفعيل`.

## 16. Required/Optional Field Clarity

Branch add/edit forms now mark:

- required: branch name, city, area, address
- optional: phone, WhatsApp

Offer form now marks key required/optional fields, including title, dates, discount fields, image/help fields, terms, and availability note.

## 17. LTR Phone/Email Fields

Added reusable LTR styling:

- `.ltr-input`
- `.ltr-value`

Applied to:

- Merchant login email input
- Branch phone/WhatsApp inputs
- Branch card phone/WhatsApp values
- Store profile contact details
- Dashboard contact details
- Offer numeric discount/price inputs

## 18. Regression Guard Confirmation

Preserved:

- merchant cannot publish directly
- submit-for-review flow
- post-submit success near action area
- create/edit draft behavior
- staff read-only behavior
- branch inline edit behavior
- branch deactivate without hard delete
- offer filters/counts
- dashboard rich cards
- Affario spelling

## 19. Commands Run

```powershell
node scripts/check-panel-text-corruption.js
```

PASS.

```powershell
npm.cmd run build
```

Run in `apps/merchant_panel`: PASS.

```powershell
npm.cmd run build
```

Run in `backend`: PASS.

```powershell
npm.cmd run test
```

Run in `backend`: PASS. 4 suites, 7 tests passed.

## 20. Known Limitations

- Existing local DB rows were not modified. If corruption is still visible in browser for store/offer names, inspect and repair only the affected demo rows with targeted SQL.
- No browser/manual QA was run in Codex.
- No database reset was run.

## 21. Manual QA Checklist

1. Start backend.
2. Start merchant panel.
3. Login as merchant.
4. Confirm dashboard Arabic clean.
5. Confirm offer filters still clean.
6. Confirm offer cards Arabic clean.
7. Confirm no `Ã˜`, `Ã™`, `Ãƒ`, `Ã‚`, or replacement characters are visible.
8. Confirm no `D91H`, `E3H`, `EF*GJ`, or `DCD` visible.
9. Confirm branch card address/area does not show `?????`.
10. Confirm offer list still loads.
11. Confirm offer counts still correct.
12. Open draft offer form.
13. Confirm buttons visible: `حفظ المسودة` / `إرسال للمراجعة` / `رجوع`.
14. Send valid offer for review.
15. Confirm status changes to `قيد المراجعة`.
16. Confirm locked-state message includes `العودة إلى قائمة العروض` near the message.
17. Copy expired offer as new.
18. Confirm old title copied.
19. Confirm description/terms copied.
20. Confirm discount type/value copied.
21. Confirm image copied or clear limitation shown.
22. Confirm dates cleared.
23. Confirm copied offer remains draft.
24. Save copied valid draft once.
25. Confirm `إرسال للمراجعة` appears immediately.
26. Open branch page.
27. Confirm required/optional labels are clear.
28. Confirm phone/WhatsApp values display LTR.
29. Click edit on lower branch.
30. Confirm inline form opens under branch and is visible/focused.
31. Confirm edited branch is highlighted and marked `قيد التعديل`.
32. Leave required fields empty and save.
33. Confirm specific inline errors.
34. Save valid branch edit.
35. Confirm save succeeds.
36. Deactivate branch.
37. Confirm branch becomes `غير نشط`.
38. Confirm inactive branch shows `إعادة تفعيل`.
39. Reactivate branch.
40. Confirm no hard delete.
41. Confirm no generic-only validation message.
42. Confirm session expired message appears only on actual session expiry.
43. Confirm corruption scan passes.
44. Confirm builds/tests pass.

## 22. Scope Compliance

- User App not modified.
- Admin Panel not modified.
- Database schema/migrations not modified.
- No packages added.
- No APK or Android build run.
- No destructive reset run.
- Product spelling remains Affario.

## 23. Final Recommendation

Manual QA should rerun the checklist above. If browser data still shows mojibake while the source scan passes, apply a targeted non-destructive DB repair for the specific corrupted local demo rows, then rerun the same QA checklist.
