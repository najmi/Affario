# Sprint 7.24-Fix3-Hotfix — LOCKDOWN Merchant Offer Flow, Branch UX, Arabic Text

## 1. Overall Status

PASS for code-level verification.

Manual browser QA is still required for acceptance because this sprint is explicitly focused on visible merchant workflows.

## 2. Files Changed

Merchant Panel:
- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/store-profile/page.tsx`
- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `apps/merchant_panel/src/lib/api.ts`

Backend merchant API:
- `backend/src/merchant/merchant-api.controller.ts`
- `backend/src/merchant/merchant-api.service.ts`

Tooling:
- `scripts/check-panel-text-corruption.js`

Documentation:
- `docs/archive/sprint-reports/docs/SPRINT_7_24_FIX3_HOTFIX_LOCKDOWN_REPORT.md`

## 3. Merchant Arabic Cleanup Summary

Audited visible Merchant Panel source strings under `apps/merchant_panel/src`.

Cleaned merchant dashboard labels, offer filters, offer card labels, branch summary labels, rejection messages, readiness text, offer form validation messages, store profile labels, and branch form messages.

Arabic remains Arabic. English replacement was not used.

## 4. Corrupted Patterns Found and Fixed

Examples found and fixed:
- `DH-)`
- `D91H6`
- `E3H/)`
- `EF*GJ`
- `DCD`
- `F47`
- `E1AH6`
- `5H1)`
- `*901`
- replacement-character text in the back-to-top button

## 5. Text Corruption Scan Command / Result

Command:

```powershell
node scripts/check-panel-text-corruption.js
```

Result: PASS.

The script now scans:
- `apps/merchant_panel/src`
- `apps/admin_panel/src`

It now fails on the previously missed visible garbage patterns, including `D91H`, `E3H`, `EF*GJ`, `DCD`, `DH-)`, `AJ Affario`, `F47`, `E1AH6`, `5H1)`, `*901`, replacement characters, and common mojibake sequences.

## 6. Why Send-for-Review Feedback Was Only Visible at Top

The form had a post-submit success panel near the top of the form and action errors were not consistently tied to the bottom action area. A merchant could click the lower action and miss the result without scrolling.

## 7. Inline Feedback Near Action

The post-submit success panel now renders near the action buttons. Validation and API errors use the same nearby action-reasons area, so the merchant sees success/failure without scrolling.

Success text near action:
- `تم إرسال العرض للمراجعة بنجاح.`
- `سيتم قفل العرض حتى يصدر قرار الإدارة.`

The return action remains:
- `العودة إلى قائمة العروض`

## 8. Why Send-for-Review Required a Second Save

New/copied drafts depended on a saved edit-route state before the follow-up send action became reliable. First save could navigate/update state before the visible send panel was ready.

## 9. First-Save State Update Fix

After saving a draft, the saved offer response now updates local state immediately. The form no longer requires a second save or refresh to show/use `إرسال للمراجعة`.

## 10. Save Draft vs Send-for-Review Behavior

- `حفظ المسودة` saves only.
- `إرسال للمراجعة` validates, saves current form data if needed, then submits.
- `رجوع` returns without submitting.
- Read-only/pending/published states do not show the send action.
- Merchants still cannot publish directly.

## 11. Copy-as-New Fix Summary

Expired offer copy now preserves safe draft fields more reliably and opens the new offer form. The copied draft remains draft-only and cannot publish directly.

## 12. Copied and Cleared Fields

Copied:
- title
- description
- terms
- availability note
- category/subcategory
- branch/scope
- discount type
- discount value
- display discount label
- price before / price after
- image reference when safely available

Cleared:
- start date
- end date

Dates must be selected again before send-for-review.

## 13. Branch Inline Edit Implementation

Branch edit now opens an inline edit form directly inside the selected branch card. Only one branch can be edited at a time.

The inline title is:

`تعديل الفرع: [branch name]`

Cancel closes the inline form without saving.

## 14. Branch Validation / Session Error Handling

Branch validation errors now appear inside the relevant add/edit form.

Messages include:
- `اسم الفرع مطلوب.`
- `المدينة مطلوبة.`
- `المنطقة مطلوبة.`
- `عنوان الفرع مطلوب.`

Session-expired behavior is separate and includes:
- `انتهت الجلسة، يرجى تسجيل الدخول من جديد`
- `تسجيل الدخول من جديد`

Validation and session messages are not intentionally combined.

## 15. Branch Deactivate Behavior

Active persisted branches show:

`إلغاء تفعيل`

Confirmation:

`هل تريد إلغاء تفعيل هذا الفرع؟`

The existing backend soft-disable is used. Inactive branches show:

`غير نشط`

Reactivation remains deferred.

## 16. Offer Delete / Archive Allowed Statuses

UI shows `حذف` for:
- draft
- rejected
- expired

UI hides delete for:
- pending_review
- approved
- published/active
- scheduled

Confirmation:
- `هل تريد حذف هذا العرض من قائمتك؟`
- `لن يظهر في قائمة العروض بعد الحذف.`

## 17. Backend Enforcement Summary

Backend `DELETE /merchant/offers/:id` remains merchant-owner and ownership protected.

Backend now enforces allowed archive statuses:
- `draft`
- `rejected`
- `expired`, including date-expired offers

Disallowed statuses throw conflict and are not archived. The operation is soft archive via `status = archived`, not hard delete.

## 18. Commands Run and Results

```powershell
npm.cmd run build
```

In `apps/merchant_panel`: PASS.

```powershell
node scripts/check-panel-text-corruption.js
```

From project root: PASS.

```powershell
npm.cmd run build
```

In `backend`: PASS.

```powershell
npm.cmd run test
```

In `backend`: PASS. 4 test suites, 7 tests passed.

## 19. Known Limitations

- Branch reactivation is deferred.
- Offer archive is soft-delete only; no hard delete was added.
- Manual browser QA remains required for final sprint acceptance.

## 20. Manual QA Checklist

1. Start backend.
2. Start merchant panel.
3. Login as merchant.
4. Confirm Merchant dashboard has clean Arabic.
5. Open offer list and confirm clean Arabic filters/cards.
6. Open draft offer form.
7. Confirm buttons visible: `حفظ المسودة`, `إرسال للمراجعة`, `رجوع`.
8. Click `إرسال للمراجعة` with invalid data.
9. Confirm exact errors appear near form actions, not only at page top.
10. Complete valid draft and click `إرسال للمراجعة`.
11. Confirm success appears near action area.
12. Confirm status changes to `قيد المراجعة` immediately.
13. Save a copied/new valid draft once.
14. Confirm `إرسال للمراجعة` appears immediately.
15. Copy expired offer as new.
16. Confirm old details are copied.
17. Confirm dates are empty or new valid dates are required.
18. Confirm copied offer does not publish directly.
19. Confirm draft/rejected/expired show `حذف`.
20. Confirm pending/published do not show `حذف`.
21. Confirm backend rejects delete/archive for disallowed statuses.
22. Open branch page.
23. Click edit on a lower branch.
24. Confirm edit form opens under that branch.
25. Leave branch required fields empty and save.
26. Confirm inline specific errors appear in the same branch form.
27. Save valid branch edit.
28. Confirm branch card updates.
29. Click `إلغاء تفعيل`.
30. Confirm confirmation appears.
31. Confirm branch becomes `غير نشط`.
32. Confirm no hard delete is exposed.
33. Confirm no mojibake/null/raw JSON.
34. Confirm corruption scan passes.
35. Confirm builds/tests pass.

## 21. Final Recommendation

Proceed to manual browser QA. Accept Sprint 7.24-Fix3-Hotfix only after all listed manual QA items pass.
