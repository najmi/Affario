# Sprint 6.1E-Polish-Fix — Compact Mobile Cards + Better Default Group Open State

## Overall Status

PASS pending manual browser verification.

This frontend-only Merchant Panel patch improves the dashboard default group open state and makes mobile offer cards more compact.

## Files Changed

- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1E_POLISH_FIX_COMPACT_MOBILE_REPORT.md`

## Default Group Open-State Changes

The dashboard now derives default open groups from the actual visible non-empty groups.

For `كل العروض`:

- `المسودات` opens by default when it has offers.
- `المرفوضة` opens by default when it has offers.
- If there are no draft or rejected offers, the first non-empty group opens by default so the dashboard does not look empty.

For specific filters:

- only the matching group appears.
- the matching group opens by default.

Users can still open and close groups manually.

## Mobile Card Compacting Changes

Mobile offer cards now use a denser layout:

- image thumbnail is compact instead of full-width/tall.
- card content sits beside the thumbnail on mobile.
- metadata becomes lightweight inline chips instead of large stacked boxes.
- readiness details are hidden on mobile, keeping only the summary.
- action buttons remain full-width/tap-friendly through existing mobile button rules.

## Readiness Indicator Changes

Desktop:

- keeps readiness summary plus detailed readiness pills.

Mobile:

- shows compact summary such as `جاهز للمراجعة 4/4`, `بحاجة لمعلومات 2/4`, or `غير مكتمل 0/4`.
- hides detailed readiness chips to reduce crowding.

## Desktop Card Polish

Desktop rich cards remain unchanged in structure:

- image thumbnail
- title
- status
- discount
- dates
- scope/branch
- readiness
- edit/submit actions

The main change is better default open state so desktop does not appear empty after loading.

## Existing Filters Preserved

Top filters are unchanged:

- `كل العروض`
- `المسودة`
- `بانتظار المراجعة`
- `المرفوضة`

They still filter locally over already-loaded offers.

## Owner / Staff Action Rules Preserved

No action behavior was changed:

- owner edit remains limited to editable offers.
- owner submit remains limited to submittable offers.
- staff remains read-only.
- pending review offers remain locked.

## Mobile Responsiveness Handling

Mobile rules now prioritize fast scanning:

- compact thumbnail width
- smaller card padding
- inline metadata chips
- compact readiness summary
- no horizontal scrolling intended
- group headers remain full-width tap targets

## Commands Run

No commands run; manual verification left to user.

Only patch edits were made after scoped source inspection.

## Known Limitations / TODOs

- Readiness remains a simple visual helper and does not block submit.
- No offer preview, archive/copy/withdraw, or image validation changes were added.

## UX/Product Opportunities

- Offer preview before submit-for-review.
- Image required before submit-for-review.
- Image size/type guardrails.
- Auto-generated thumbnails.
- Better readiness score based on admin review rules.
- Grouping by time period later:
  - `عروض هذا الشهر`
  - `عروض الشهر القادم`
  - `عروض منتهية`
- Archive/copy/withdraw offer actions.
- Mobile quick actions.

## Manual Verification Steps

Start backend:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\backend"
npm.cmd run start:dev
```

Start Merchant Panel:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\merchant_panel"
$env:NEXT_PUBLIC_AFFARIO_API_BASE_URL="http://localhost:3000"
npm.cmd run dev -- -p 3001
```

Open:

```text
http://localhost:3001
```

Manual checks:

- Owner login still works.
- Dashboard loads.
- `كل العروض` does not look empty after loading.
- Draft/rejected groups open by default when non-empty.
- If draft/rejected are empty, first non-empty group opens by default.
- Specific filters show and open only the matching group.
- Groups can still be opened and closed.
- Mobile cards are shorter and easier to scan.
- Mobile readiness summary is compact.
- Mobile cards have no horizontal scrolling.
- Existing image thumbnails/placeholders still work.
- Owner edit/submit rules still work.
- Staff remains read-only.
- Pending review remains locked.

## Scope Compliance

Confirmed not modified:

- `backend`
- `apps/user_app`
- `apps/admin_panel`
- database schema/migrations

No destructive command was used.

## Final Recommendation

ACCEPT Sprint 6.1E-Polish-Fix after manual verification confirms default groups open usefully and mobile cards are compact enough for comfortable scanning.
