# Sprint 6.2B-A-Fix - Rejection Reason Selectable List

## Overall Status

PASS WITH MANUAL VERIFICATION REQUIRED - focused Admin Panel UI fix completed.

## Files Changed

- `apps/admin_panel/src/app/deal-reviews/page.tsx`
- `apps/admin_panel/src/app/globals.css`
- `docs/archive/sprint-reports/admin_panel/SPRINT_6_2B_A_FIX_REJECTION_REASON_LIST_REPORT.md`

## UI Change From Chips To Selectable List

- Rejection reason templates no longer render visually as small chips/capsules.
- The existing template controls now render as full-width selectable rows.
- Long Arabic text wraps naturally inside each row.
- A selected reason row receives a subtle active state.
- Added helper text: `اختر سبباً جاهزاً أو اكتب سبباً مخصصاً`.

## Desktop Layout Behavior

- Reason rows fit inside the review detail panel without horizontal scrolling.
- The list has a bounded vertical height and scrolls internally if needed.
- The final rejection reason textarea remains below the template list.
- Approve/reject buttons remain in the existing decision area.

## Mobile Layout Behavior

- Mobile full-screen review flow is preserved.
- Templates appear after tapping reject and opening the rejection reason area.
- Reason rows use full available width and wrap long Arabic text.
- The textarea remains usable below the selectable reason list.
- Sticky mobile actions remain visible only inside selected-offer review mode.

## Template Selection Behavior

- Selecting a template replaces the current textarea value.
- Admin can still edit the final reason after selecting a template.
- Selecting another template replaces the reason with the newly selected template.
- Reject without reason remains blocked.

## Preserved Behavior

- Admin login/logout preserved.
- Mobile navigation preserved.
- Grouped queue by store preserved.
- Mobile full-screen review flow preserved.
- Desktop split-view preserved.
- Compact detail summary and constrained image size preserved.
- Approve flow preserved.
- Reject flow and confirmation dialog preserved.
- Loading states and duplicate-click prevention preserved.
- Empty/error/loading states preserved.
- RTL layout preserved.
- Product spelling remains Affario.

## Commands Run

- Read-only inspection commands only with `Get-Content` / `Select-String`.
- No build, lint, tests, dev server, backend commands, Prisma commands, browser verification, or destructive commands were run.

## Known Limitations/TODOs

- Rejection reason templates remain hardcoded in the Admin Panel for now.
- Manual browser verification is required for final desktop/mobile spacing.

## UX/Product Opportunities

- Convert hardcoded rejection reasons to backend-configured templates later.
- Add categories for rejection reasons: الصورة, السعر, التاريخ, التصنيف, النص.
- Allow multiple rejection reasons to be combined later.
- Show field-level guidance to merchants.
- Add merchant-side rejection reason visibility.

## Manual Verification Steps

1. Start backend:
   `cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\backend"`
   `npm.cmd run start:dev`
2. Start Admin Panel:
   `cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\admin_panel"`
   `$env:NEXT_PUBLIC_AFFARIO_API_BASE_URL="http://localhost:3000"`
   `npm.cmd run dev -- -p 3002`
3. Open `http://localhost:3002`.
4. Login with `superadmin@affario.local` / `AffarioAdmin123!`.
5. Open `مراجعة العروض`.
6. Select a pending review offer.
7. Press `رفض العرض`.
8. Confirm templates appear as readable selectable rows, not broken chips.
9. Select a reason and confirm the textarea is filled.
10. Edit the reason and reject.
11. Confirm approve still works.
12. Confirm mobile full-screen review flow remains intact.

## Scope Compliance

- `backend` was not modified.
- `apps/merchant_panel` was not modified.
- `apps/user_app` was not modified.
- Database schema/migrations were not modified.
- No destructive command was used.

## Final Recommendation

Manual verify Sprint 6.2B-A-Fix. If rejection reasons are readable on desktop and mobile and reject/approve still work, accept the fix.
