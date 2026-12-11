# Sprint 7.24-Fix2 Merchant UX + Admin Navigation MVP Report

## 1. Overall status
Implemented MVP cleanup for merchant offer submission clarity, merchant branch management, admin role handling, and honest admin navigation. Merchant and admin panel production builds pass.

## 2. Files changed
- `apps/merchant_panel/src/lib/api.ts`
- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/components/MerchantLayout.tsx`
- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/store-profile/page.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `apps/admin_panel/src/lib/api.ts`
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
- `docs/archive/sprint-reports/docs/SPRINT_7_24_FIX2_MERCHANT_UX_ADMIN_NAV_MVP_REPORT.md`

## 3. Root cause of merchant send-for-review confusion
The merchant UI relied on a generic API error and separated saving from review submission. Completeness was shown as a score, not as actionable blocking reasons.

## 4. Validation reason improvements
The offer form now computes inline Arabic reasons before calling submit. It distinguishes missing title, discount, dates, invalid date order, expired end date, and missing store/category linkage. Backend error messages are no longer flattened when the API returns a specific message.

## 5. Required vs optional completeness model
Required blockers: title, discount percent, start date, end date, valid date window, non-expired end date, linked store/category reference.
Recommended only: description, terms, image, availability/public notes.

## 6. Direct send-for-review action summary
The offer form has both `حفظ كمسودة` and `إرسال للمراجعة`. Submitting from the form saves first, then sends to review. Merchants still cannot publish directly.

## 7. Merchant status label/state behavior changes
Merchant status display now uses clean Arabic labels for draft, pending review, needs edit, rejected, approved/published, and expired. Dashboard readiness details only show for editable states.

## 8. Session expiry handling
The backend access token remains at 15 minutes. The UI now shows an inline login action when the session expires during form actions and preserves the visible draft in local storage best-effort.

## 9. Merchant navigation cleanup
Sidebar labels now clarify dashboard, add offer, store/branch data, and submit new data. Form actions include return links to offers/dashboard.

## 10. Merchant offers toolbar layout changes
The primary add-offer action remains visually separated from filters via existing `add-offer-action` and toolbar spacing rules.

## 11. Compact offer form layout changes
The large guidance copy was replaced with a compact intro. Existing responsive form sections and two-column rows remain.

## 12. Image preview fix
Merchant upload preview now uses `object-fit: contain` with a bounded neutral background so the full image is visible.

## 13. Expired offer renew/copy behavior
Expired offer cards now expose `نسخ كعرض جديد`. It copies safe offer fields into a new draft and intentionally clears dates.

## 14. Merchant branch management
Implemented real merchant branch management through existing `/merchant/branches` APIs: list, add, edit, and soft-disable. No hard delete, no maps.

## 15. Admin role switcher removal/handling
Removed the role switcher. Admin layout reads `/auth/me` and displays the role read-only.

## 16. Admin permission/role behavior
Backend remains the permission source. The UI no longer allows changing the current admin role.

## 17. Admin sidebar routes/pages added
All sidebar routes navigate to real pages. Unsupported routes use controlled placeholders.

## 18. Functional MVP admin pages
- Dashboard: real pilot ops counts.
- Stores: real list/add/edit/activate/deactivate via `pilot-ops`.
- Offer review: existing review queue remains.
- Store requests: existing submissions page remains.
- Taxonomy: real read-only categories/cities/areas.
- Analytics: simple counts only.

## 19. Controlled placeholders
Reports, seasons/campaigns, placements, admin users/permissions, and audit log are placeholders because no safe MVP backend/model/API exists for those operations.

## 20. Store/branch/location operations summary
Admin stores support core store fields and active/inactive status. Admin branch detail is explicitly deferred. Merchant branch management is functional.

## 21. Offer operations consistency summary
Ops/Admin direct offer publishing flow was not weakened. Merchant flow still only sends to review.

## 22. Commands run and results
- `npm.cmd run build` in `apps/admin_panel`: PASS.
- `npm.cmd run build` in `apps/merchant_panel`: PASS.
- Initial `npm run build` failed in PowerShell because `npm.ps1` is blocked by execution policy; rerun with `npm.cmd`.

## 23. Known limitations
Some older merchant/admin strings outside the new navigation/action surfaces still contain legacy mojibake and should be cleaned in a dedicated localization pass. Admin branch management needs a dedicated Ops branch endpoint to be fully operational from admin.

## 24. Manual QA checklist
Use the checklist from the sprint request. Priority smoke: merchant create/edit submit invalid/expired/valid offer, image preview, branch add/edit/deactivate, admin sidebar route sweep, admin stores add/edit/toggle, admin role read-only display.

## 25. Scope compliance
No User App UI changes, no APK build, no dependency upgrades, no database reset, no payments, no push notifications, no fake admin actions.

## 26. Final recommendation
Accept for pilot QA after manual browser verification of authenticated merchant/admin flows against a running backend.
