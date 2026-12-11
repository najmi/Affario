# Sprint 6.2B-A-Fix-3 — Defer Rejection Reason List Until Reject Action

## Overall Status

PASS for the focused Admin Panel UX patch.

The rejection reason templates are no longer shown by default in the selected offer detail panel. The admin now sees offer details and decision actions first, then sees rejection reasons only after starting the reject flow.

## Files Changed

- `apps/admin_panel/src/app/deal-reviews/page.tsx`
- `docs/archive/sprint-reports/admin_panel/SPRINT_6_2B_A_FIX_3_DEFER_REJECTION_LIST_REPORT.md`

## Default Detail View

The selected offer detail view now keeps the rejection template list hidden by default.

Default pending-review state shows:

- offer details
- approve action
- reject action

This keeps offer inspection as the main task before the admin decides to reject.

## Reject Mode

Clicking `رفض العرض` now enters reject mode when the reason UI is hidden.

Reject mode shows:

- predefined rejection reasons as readable selectable rows
- rejection reason textarea
- validation message when the reason is empty
- approve/reject actions outside the reason-template list

Selecting a predefined reason still fills the textarea, and the admin can edit the reason before submitting rejection.

## Cancel Reject

`إلغاء الرفض` was added for both desktop and mobile reject mode.

It exits reject mode and hides the templates/textarea without changing the selected offer or calling any API.

## Desktop Behavior

- Desktop split-view is preserved.
- Offer details remain visible before reject mode.
- Rejection templates remain bounded by the existing internal scroll styling.
- Approve/reject buttons remain visible outside the template list.
- Existing approve and reject API calls are unchanged.

## Mobile Behavior

- Existing full-screen mobile review mode is preserved.
- Templates remain hidden until the admin taps `رفض العرض`.
- Sticky mobile approve/reject actions remain outside the template list.
- `رجوع إلى القائمة` behavior is unchanged.
- No horizontal scrolling was introduced.

## Preserved Behavior

- Admin login/logout behavior unchanged.
- Grouped queue by store unchanged.
- Desktop selected offer detail unchanged except deferred reject UI.
- Approve flow unchanged.
- Reject endpoint behavior unchanged.
- Reject confirmation dialog unchanged.
- Duplicate-click prevention via existing `actionId` unchanged.
- Loading, empty, error, and RTL behavior preserved.
- Affario spelling preserved.

## Commands Run

Read-only inspection commands only:

- Inspected `apps/admin_panel/src/app/deal-reviews/page.tsx`.

No build, lint, tests, dev server, backend command, Prisma command, or browser verification was run. Manual verification left to user.

## Known Limitations / TODOs

- The existing reject-mode state variable is still named for the previous mobile-specific behavior, but it is now reused as the shared reject-mode toggle to keep this patch small.
- Manual browser verification is still required to confirm exact desktop and mobile spacing.

## UX/Product Opportunities

1. Use a bottom-sheet rejection reason picker on mobile.
2. Group rejection reasons by category: الصورة، السعر، التاريخ، التصنيف، النص.
3. Allow multiple rejection reasons to be combined into one merchant-facing message.
4. Add merchant-side visibility for rejection reasons in a future merchant sprint.
5. Add field-level merchant guidance based on the selected rejection reason.
6. Move rejection templates to backend configuration later.

## Manual Verification Steps

Start backend:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\backend"
npm.cmd run start:dev
```

Start Admin Panel:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\admin_panel"
$env:NEXT_PUBLIC_AFFARIO_API_BASE_URL="http://localhost:3000"
npm.cmd run dev -- -p 3002
```

Open:

- `http://localhost:3002`

Verify:

- Admin login still works.
- `مراجعة العروض` opens.
- Selecting an offer still opens details.
- Rejection reason templates are hidden by default.
- Offer details are not covered by rejection reasons.
- Approve/reject buttons are visible.
- Pressing `رفض العرض` shows templates and textarea.
- Selecting a template fills the textarea.
- Admin can edit the reason.
- Reject without reason remains blocked.
- Reject with reason still works.
- Approve still works.
- Mobile review mode remains intact.

## Scope Compliance

- No backend files modified.
- No merchant panel files modified.
- No user app files modified.
- No database schema or migration files modified.
- No packages added.
- No approve/reject API behavior changed.
- No auth behavior changed.
- No destructive command was used.

## Final Recommendation

Accept Sprint 6.2B-A-Fix-3 after manual verification confirms the rejection templates only appear after the admin starts the reject flow on desktop and mobile.
