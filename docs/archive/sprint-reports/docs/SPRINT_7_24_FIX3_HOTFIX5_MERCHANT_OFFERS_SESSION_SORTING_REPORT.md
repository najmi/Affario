# Sprint 7.24-Fix3-Hotfix5 — Merchant Offers List, Copy Flow, Session, Sorting UX

## 1. Overall Status

PASS for the scoped implementation and automated checks run in Codex.

This patch focused on Merchant Panel offer list, copy-as-new, session duration, logout confirmation, sorting, scroll stability, and card feedback. It did not modify the User App or Admin Panel.

## 2. Files Changed

- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `apps/merchant_panel/src/app/store-profile/page.tsx`
- `apps/merchant_panel/src/components/MerchantLayout.tsx`
- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/lib/api.ts`
- `backend/src/auth/auth.service.ts`
- `backend/src/merchant/merchant-api.service.ts`
- `docs/archive/sprint-reports/docs/SPRINT_7_24_FIX3_HOTFIX5_MERCHANT_OFFERS_SESSION_SORTING_REPORT.md`

## 3. Copy-As-New Root Cause

The copy flow stored copied offer data in localStorage, then the new offer form removed it immediately during load. In React/Next development mode, effects can run twice, so the second load could see no copy payload and reset the form to empty.

Fix:

- Added an explicit `mapExpiredOfferToDraftCopy()` helper.
- The new form no longer removes the copied payload on first read.
- The copied payload is cleared after a successful save.
- The copied payload expires after 30 minutes to avoid stale drafts.

## 4. Offer Source Fields Available From API

Merchant offer responses now include:

- title
- description
- categoryId
- subcategoryId
- branchId
- scope
- discountType
- discountValue
- displayDiscountLabel
- priceBefore
- priceAfter
- startDate
- endDate
- terms
- availabilityNote
- imageId
- imageUrl
- createdAt
- updatedAt

## 5. Draft Form Fields Expected

The draft form expects:

- title
- description
- categoryId
- subcategoryId
- branchId
- discountType
- discountValue
- displayDiscountLabel
- priceBefore
- priceAfter
- startDate
- endDate
- terms
- availabilityNote

Image reference state is handled separately with `imageId` / `imageUrl`.

## 6. Copy Mapping Before/After

Before:

- copy payload could be removed before the visible form settled
- fields appeared empty in dev/manual QA
- image-copy failure could be unclear

After:

- copied title, description, terms, discount fields, category/subcategory, branch, availability note, and image reference are mapped through an isolated helper
- dates remain cleared
- copied image behavior is explicit

Self-check:

Input expired offer:

- title: `Old Deal`
- description: `Old description`
- terms: `Old terms`
- discountType: `percentage`
- discountValue: `50`
- imageId: `media-1`
- old dates present

Expected copied draft:

- title: `Old Deal`
- description: `Old description`
- terms: `Old terms`
- discountType: `percentage`
- discountValue: `50`
- imageId: `media-1`
- startDate: empty
- endDate: empty
- status: draft after save

## 7. Image Copy Behavior

- If `imageId` is available, the form attempts to relink it on save.
- If only `imageUrl` is available, the form shows: `لم يتم نسخ الصورة، يرجى اختيار صورة جديدة.`
- If relinking fails, the draft data still saves and the form shows a clear Arabic note.

## 8. Fields Copied

Copied:

- title
- description
- terms
- availability note
- category/subcategory
- branch/scope through `branchId`
- discount type/value
- display discount label
- price before/after
- image id/url when available

## 9. Fields Intentionally Cleared

Cleared/not copied:

- original offer id
- start date
- end date
- review status
- publication status
- admin/internal review notes
- archived/deleted status

## 10. Session Expiry Investigation

Merchant Panel stores the returned access and refresh tokens in localStorage, but it does not currently perform refresh-token renewal. The backend access token was 15 minutes, which is too short for manual merchant editing flows without renewal.

## 11. Current Token/Session Duration

Access token duration changed from 15 minutes to 2 hours:

- file: `backend/src/auth/auth.service.ts`
- value: `2 * 60 * 60`

Refresh token/session TTL remains 90 days in the backend.

## 12. Refresh/Session Renewal

Backend refresh exists, but Merchant Panel does not yet implement automatic refresh renewal. This patch chose the safe pilot adjustment: a 2-hour access token, not unlimited sessions.

## 13. Session Duration Changes

Changed:

- access token: 15 minutes -> 2 hours

No unlimited sessions were added.

## 14. API Error Handling Fix Summary

The previous branch payload issue from Hotfix4 remains fixed: branch create/update no longer sends unsupported `status`. Validation errors are handled separately from unauthorized errors.

## 15. Validation Errors vs Session Expired

Validation and 400/409 errors remain mapped to inline validation/generic action errors. Session-expired UI is reserved for true unauthorized responses.

## 16. Duplicate Login Text/Button Fix

No additional duplicated login copy was added. Existing session-expired messages remain as one message plus one login action where applicable.

## 17. Strange `9` Artifact Root Cause

The offer group chevron rendered literal fallback characters:

- open: control character
- closed: `"9"`

Fix:

- replaced with visible chevrons: `⌃` and `⌄`
- offer count remains once in the group badge

## 18. Offer Sorting Implementation

Added compact sorting control:

- `آخر تعديل` default
- `الأحدث إنشاءً`
- `تاريخ النهاية الأقرب`
- `تاريخ النهاية الأبعد`

Sorting applies after the selected status filter, so counts remain based on the full offer set.

## 19. Branch Ordering Behavior

Branches are displayed active first. A helper note explains:

`مرتبة حسب الحالة، النشطة أولاً.`

No advanced branch filters were added.

## 20. Logout Confirmation

`تسجيل الخروج` now asks:

`هل تريد تسجيل الخروج؟`

Cancel keeps the merchant logged in. Confirm clears the local session and calls backend logout best-effort.

## 21. Scroll/Focus After Delete/Archive

After delete/archive:

- the offer is removed from local state
- the page scrolls to the offer list section, not branches
- a list-level success message is shown near the offers section

## 22. Action Feedback Placement

Delete/send feedback now appears near the offers list and includes the affected offer title when safe, for example:

`تم حذف عرض "..." من قائمتك.`

This avoids top-only hidden feedback.

## 23. Rejected Card Simplification

Rejected cards are shorter:

- hide the full metadata pill grid
- hide duplicated status notice
- keep title, discount, rejected badge, rejection reason, compact dates, and allowed actions

The rejection reason remains visible.

## 24. Regression Guard Confirmation

Preserved:

- Arabic text cleanliness
- offer filters/counts
- send-for-review behavior
- locked-state next action
- merchant cannot publish directly
- branch edit/deactivate/reactivate behavior
- LTR phone fields
- safe delete/archive states
- Affario spelling

## 25. Commands Run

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

## 26. Known Limitations

- Merchant Panel still does not automatically refresh access tokens. It now uses a 2-hour access token for pilot usability.
- Browser/manual QA was not run in Codex.
- If API data rows are already corrupted in the local DB, source scanning cannot repair those rows.

## 27. Manual QA Checklist

1. Start backend.
2. Start merchant panel.
3. Login as merchant.
4. Confirm dashboard Arabic still clean.
5. Confirm offer cards Arabic still clean.
6. Confirm offer filters/counts still correct.
7. Confirm no strange `9` artifacts on section edges.
8. Open expired offer.
9. Click `نسخ كعرض جديد`.
10. Confirm old title copied.
11. Confirm description/terms copied.
12. Confirm discount type/value copied.
13. Confirm branch/scope/store copied if safe.
14. Confirm image copied or clear note shown.
15. Confirm dates are empty/new valid.
16. Save copied draft once.
17. Confirm `إرسال للمراجعة` appears immediately if valid.
18. Confirm copied offer cannot publish directly.
19. Confirm session duration is documented.
20. Edit store/profile data normally.
21. Confirm no random session-expired message appears.
22. Trigger validation error in store/branch form.
23. Confirm validation error does not show session expired.
24. Simulate/observe real session expiry if practical.
25. Confirm real expiry shows one message and one login action.
26. Click `تسجيل الخروج`.
27. Confirm logout confirmation appears.
28. Cancel logout and confirm user remains logged in.
29. Confirm logout and confirm user logs out.
30. Delete/archive expired offer.
31. Confirm page does not jump to branches/random section.
32. Confirm delete feedback visible near card/list or fixed toast.
33. Confirm feedback identifies affected offer if safe.
34. Confirm rejected offer card is shorter.
35. Confirm rejection reason remains visible.
36. Confirm rejected offer actions remain clear.
37. Confirm offer sorting dropdown/control works.
38. Confirm sorting applies within selected filter.
39. Confirm counts remain correct after sorting.
40. Confirm branch ordering remains understandable.
41. Confirm phone/WhatsApp LTR still works.
42. Confirm branch edit/deactivate/reactivate still works.
43. Confirm merchant cannot publish directly.
44. Confirm corruption scan passes.
45. Confirm builds/tests pass.

## 28. Final Recommendation

Proceed to manual QA for Sprint 7.24-Fix3-Hotfix5. If QA passes, accept this merchant quality lockdown patch and continue with the next planned sprint.
