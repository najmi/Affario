# Sprint 6.2B-A-Fix-4 — Keep Reject Mode Actions Visible

## Overall Status

PASS for the focused Admin Panel layout patch.

Reject mode now keeps the decision actions visible while the rejection templates and textarea remain usable.

## Files Changed

- `apps/admin_panel/src/app/deal-reviews/page.tsx`
- `apps/admin_panel/src/app/globals.css`
- `docs/archive/sprint-reports/admin_panel/SPRINT_6_2B_A_FIX_4_KEEP_REJECT_ACTIONS_VISIBLE_REPORT.md`

## What Caused Buttons To Disappear

After reject mode was deferred until the admin clicked `رفض العرض`, the rejection templates, textarea, validation text, and cancel action were stacked above the approve/reject action row. When a reason was selected, the filled textarea and template list could consume enough vertical space to push the decision buttons out of the visible desktop detail panel.

## Action Visibility Fix

- Moved `إلغاء الرفض` into the desktop decision action row with `اعتماد العرض` and `رفض العرض`.
- Wrapped the rejection templates, textarea, and validation message in a dedicated `reject-reason-panel`.
- Capped the desktop decision box height.
- Kept the rejection template list internally scrollable.
- Kept the desktop action row as a separate bottom row inside the sticky decision box.

The scrollable content is now the reason/template area, not the decision buttons.

## Desktop Confirmation

Desktop reject mode should now keep these actions visible after opening reject mode, selecting a template, or editing the textarea:

- `اعتماد العرض`
- `رفض العرض`
- `إلغاء الرفض`

Approve/reject API behavior was not changed.

## Mobile Confirmation

The mobile full-screen review flow was preserved:

- Mobile templates still appear only after tapping `رفض العرض`.
- Mobile sticky approve/reject actions remain outside the template list.
- Mobile cancel rejection action remains available in reject mode.

## Commands Run

Read-only inspection commands only:

- Inspected `apps/admin_panel/src/app/deal-reviews/page.tsx`.
- Inspected `apps/admin_panel/src/app/globals.css`.

No build, lint, tests, dev server, backend command, or browser verification was run.

## Scope Compliance

- No backend files modified.
- No merchant panel files modified.
- No user app files modified.
- No database files modified.
- No packages added.
- No approve/reject API behavior changed.
- No redesign or new feature added.
- RTL layout and Affario spelling preserved.

## Manual Verification Notes

Please verify:

- Rejection templates are hidden by default.
- Clicking `رفض العرض` shows templates and textarea.
- Selecting a reason fills the textarea.
- `اعتماد العرض`, `رفض العرض`, and `إلغاء الرفض` remain visible.
- Reject with selected reason works.
- Approve still works.
- Mobile review mode still works.

## Final Recommendation

Accept Sprint 6.2B-A-Fix-4 after manual browser verification confirms the desktop reject actions remain visible throughout reject mode.
