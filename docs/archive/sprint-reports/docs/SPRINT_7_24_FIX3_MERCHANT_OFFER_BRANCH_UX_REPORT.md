# Sprint 7.24-Fix3 — Merchant Offer Form & Branch UX Polish

## 1. Overall Status

PASS.

The Merchant Panel offer form and branch UX polish patch is implemented. A minimal backend change was added only for safe draft-offer deletion because no existing merchant draft delete endpoint was available.

## 2. Files Changed

Merchant Panel:
- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/store-profile/page.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `apps/merchant_panel/src/lib/api.ts`

Backend, only for safe draft deletion:
- `backend/src/merchant/merchant-api.controller.ts`
- `backend/src/merchant/merchant-api.service.ts`

Documentation:
- `docs/archive/sprint-reports/docs/SPRINT_7_24_FIX3_MERCHANT_OFFER_BRANCH_UX_REPORT.md`

## 3. Date Validation Changes

- The end date input now uses `min` based on today or the selected start date, whichever is later.
- Manual invalid date entry is caught before save or send-for-review.
- Save draft and send-for-review both run the same form validation.

## 4. Exact Expired-Date Error Behavior

If the end date is already expired, the form shows:

`تاريخ نهاية العرض منتهي، يرجى اختيار تاريخ جديد.`

This appears through the form action reasons and main error state rather than falling back to a generic-only message.

## 5. Offer Page Title/Intro Cleanup

- Edit title: `تعديل بيانات العرض`
- New title: `إضافة عرض جديد`
- Removed duplicated inner title text.
- Replaced outdated review-board-only helper with:
  `يمكنك حفظ العرض كمسودة أو إرساله للمراجعة عند اكتمال البيانات.`
- Reduced top form introduction to a compact helper.

## 6. Category Helper Placement

The helper now appears under the main category field:

`يتم تحديد التصنيف الرئيسي حسب فئة المتجر.`

It no longer appears as a separate large instruction block.

## 7. Image Section Changes

- Image section is now compact with preview/action on one side and help text on the other.
- Preview uses contained image display.
- Selected images are uploaded when saving draft or sending for review.
- Image remains recommended, not blocking.

## 8. Image Action Confirmation

Only `اختيار الصورة` remains in the image section.

The separate `رفع الصورة` button and separate upload flow were removed.

## 9. Discount Type Dynamic Field Behavior

Selector options:
- `بدون نوع محدد`
- `نسبة الخصم`
- `قيمة الخصم`
- `تخفيض سعر`

Behavior:
- No type: only selector is shown.
- Percentage: percentage value and display label are shown.
- Fixed amount: discount value is shown.
- Price drop: price before and price after are shown.
- Validation now applies only to fields relevant to the selected discount type.

## 10. Discount Backend Compatibility / Limitations

The backend already supports `percentage`, `fixed_amount`, and `price_drop`. No public User App contract changes were made.

Existing old discount values may remain in the database if they were previously saved under another type; this patch prevents irrelevant hidden fields from being re-submitted by the form.

## 11. Draft Delete Behavior

- Draft offer cards show `حذف`.
- Confirmation text:
  - `هل تريد حذف هذه المسودة؟`
  - `لا يمكن التراجع عن هذه العملية.`
- Backend endpoint added: `DELETE /merchant/offers/:id`
- The endpoint is owner-only, same-store only, and only allows status `draft`.
- Deletion is implemented as safe archive status, not hard delete.
- Reviewed, active, published, rejected, needs-edit, and expired offers cannot use this action.

## 12. Offer Card Height / Repetition Cleanup

The repeated lower non-editable helper was removed from offer cards. Cards now rely on one compact status notice.

## 13. Copy-as-New Behavior for Expired Offers

Expired offer cards now show:

`نسخ كعرض جديد`

Clicking it stores safe copied fields locally and opens the new offer form. Dates are cleared so the merchant must choose valid new dates. The copied offer remains a draft and cannot publish directly.

## 14. Branch Inline/Edit Behavior

Branch edit now scrolls/focuses the form and clearly changes the form title to:

`تعديل الفرع: [branch name]`

This keeps the existing form but makes edit mode obvious.

## 15. Branch Deactivate/Delete Behavior

- Branch card action uses `إلغاء تفعيل`.
- Confirmation text: `هل تريد إلغاء تفعيل هذا الفرع؟`
- Existing backend branch disable remains a soft-disable through `DELETE /merchant/branches/:id`.
- Inactive branches display `غير نشط`.
- Reactivation is not implemented in this sprint.

## 16. Commands Run and Results

- `npm.cmd run build` in `apps/merchant_panel`: PASS
- `node scripts/check-panel-text-corruption.js`: PASS
- `npm.cmd run build` in `backend`: PASS
- `npm.cmd run test` in `backend`: PASS, 4 suites / 7 tests passed

## 17. Known Limitations

- Branch reactivation is deferred because the current merchant UX/backend flow only exposes soft-disable.
- The draft delete endpoint archives draft offers; it does not hard-delete rows.
- No admin branch management was added.

## 18. Manual QA Checklist

1. Start backend.
2. Start merchant panel.
3. Login as merchant owner.
4. Open add/edit offer.
5. Confirm one title only.
6. Confirm outdated review-board-only message is removed.
7. Confirm category helper is beside/under category field.
8. Confirm end date cannot be selected in the past.
9. Manually enter a past end date if possible and confirm exact error.
10. Confirm image section has only `اختيار الصورة`.
11. Select image and save draft.
12. Confirm image uploads/saves with draft.
13. Select each discount type and confirm only relevant fields appear.
14. Confirm hidden fields are not required.
15. Confirm discount fields align compactly on desktop.
16. Create draft and confirm `حذف` appears.
17. Delete draft after confirmation.
18. Confirm non-draft offers do not show `حذف`.
19. Confirm pending/reviewed offer cards are shorter and no repeated message.
20. Confirm expired offer shows `نسخ كعرض جديد`.
21. Click `نسخ كعرض جديد`.
22. Confirm new draft opens with old details and empty/new valid dates.
23. Confirm copied offer does not publish directly.
24. Open store/branch page.
25. Click branch edit.
26. Confirm edit focuses correct branch form.
27. Deactivate branch.
28. Confirm inactive status appears.
29. Confirm no hard delete is exposed for persisted branch.
30. Confirm no mojibake/null/raw JSON.
31. Confirm merchant build passes.

## 19. Final Recommendation

ACCEPT Sprint 7.24-Fix3 after manual browser QA confirms the listed merchant workflows.
