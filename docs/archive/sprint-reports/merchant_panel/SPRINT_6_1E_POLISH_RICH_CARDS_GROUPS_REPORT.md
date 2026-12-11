# Sprint 6.1E-Polish — Rich Offer Cards + Collapsible Dashboard Groups

## Overall Status

PASS pending manual browser verification.

This patch improves the Merchant Panel dashboard offer area with richer offer cards and collapsible status groups. It is a frontend-only Merchant Panel polish patch.

## Files Changed

- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `apps/merchant_panel/src/lib/api.ts`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1E_POLISH_RICH_CARDS_GROUPS_REPORT.md`

## Dashboard Card Changes

Offer cards now show a richer operational summary instead of only title/date text:

- image thumbnail when `imageUrl` exists
- clear `بدون صورة` placeholder when no image is present
- offer title
- status badge
- discount summary
- category/subcategory summary when available
- store-level or branch-level scope
- branch label when available
- start/end date range
- readiness indicators
- existing edit/submit actions according to current owner rules

No fake analytics, fake metrics, charts, revenue, sales, or unused pages were added.

## Offer Fields Displayed

The cards use existing or optional backend fields defensively:

- `title`
- `status`
- `displayDiscountLabel`
- `discountType`
- `discountValue`
- `categoryId`
- `subcategoryId`
- optional nested `category`
- optional nested `subcategory`
- `scope`
- `branchId`
- optional nested `branch`
- `startDate`
- `endDate`
- `imageId`
- `imageUrl`

If a readable label is missing, the UI uses Arabic fallbacks instead of displaying long UUIDs prominently.

## Image Thumbnails / Placeholders

Images use `resolveImageUrl(imageUrl)` from the existing Merchant Panel API helper.

Behavior:

- absolute image URLs are preserved
- `/uploads/...` URLs resolve against the API base URL
- missing images show `بدون صورة`
- thumbnails are rendered in a fixed-size area with `object-fit: cover`

## Readiness Indicators

Readiness is visual only and does not block editing or submit actions.

Checks:

- `صورة`: ready if `imageUrl` or `imageId` exists
- `فئة فرعية`: ready if `subcategoryId` exists
- `تواريخ`: ready if `startDate` and `endDate` exist
- `التفاصيل`: ready if title exists and a discount/display value exists

Overall labels:

- `جاهز للمراجعة`
- `بحاجة لمعلومات`
- `غير مكتمل`

## Collapsible Groups

Grouping is local frontend logic over the already-loaded offers array. No backend calls or new endpoints were added.

Groups included:

- `المسودات`
- `بانتظار المراجعة`
- `المرفوضة`
- `المنشورة أو النشطة`
- `المنتهية`
- `عروض أخرى`

Group headers show title, helper text, count, and open/closed indicator.

## Default Open / Closed Behavior

When `كل العروض` is selected:

- `المسودات` opens by default
- `المرفوضة` opens by default
- other groups are visible when they have offers, but collapsed by default

When a specific top filter is selected:

- only that matching group appears
- it opens by default

Empty groups are hidden unless the selected filter has no results, in which case the existing empty state remains:

- `لا توجد عروض ضمن هذا الفلتر حالياً`

## Existing Filters Preserved

The existing dashboard filters remain:

- `كل العروض`
- `المسودة`
- `بانتظار المراجعة`
- `المرفوضة`

They still filter locally over the already-loaded offers array.

## Owner / Staff Action Rules Preserved

Existing action behavior remains:

- `تعديل` appears only for editable owner offers
- `إرسال للمراجعة` appears only for submittable owner offers
- staff remains read-only
- pending review and non-editable statuses remain locked

Submit-for-review behavior was not changed.

## Mobile Responsiveness

Mobile-first CSS was added for the dashboard offer area:

- cards stack into one column on smartphone widths
- thumbnails become full-width and fixed-height
- metadata becomes two columns, then one column on very narrow screens
- group headers have a larger tap target
- readiness pills wrap cleanly
- edit/submit buttons inherit existing full-width mobile button behavior
- no horizontal scrolling is intended

## Specific Mobile UX Decisions

- Group headers use a full-width button for easier thumb tapping.
- Offer image is prominent but bounded so it does not break layout.
- Readiness indicators are compact pills instead of a long checklist.
- Metadata is displayed in small cards to stay readable without a table layout.

## Performance Considerations

- Uses existing `imageUrl` only.
- No external image libraries were added.
- No full-size natural image layout is used.
- Grouping/filtering is simple local array logic.

## Existing Behavior Not Changed

Confirmed by code path:

- image upload/reopen behavior was not changed
- subcategory persistence was not changed
- store-category backend validation was not changed
- category/subcategory editing behavior was not changed
- branch selection/clearing behavior was not changed
- auth/session behavior was not changed

## Commands Run

No build, lint, test, dev-server, backend, frontend, Prisma, browser, or destructive commands were run.

Only scoped read-only file inspection/search commands were run. Manual verification is left to the user.

## Known Limitations / TODOs

- Category/subcategory display uses readable nested labels only if backend responses include them; otherwise it shows safe Arabic fallbacks.
- Readiness score is intentionally simple and visual-only.
- No archive/copy/withdraw/bulk actions were added.

## UX/Product Opportunities

- Add offer preview before submit-for-review.
- Consider requiring an image before submit-for-review later.
- Add clearer image size/type guardrails.
- Generate backend thumbnails for faster dashboards.
- Improve readiness scoring with admin review requirements.
- Add archive/copy/withdraw actions in a later sprint.
- Add future grouping by time period:
  - `عروض هذا الشهر`
  - `عروض الشهر القادم`
  - `عروض منتهية`
- Revisit validation if stores later support multiple categories.
- Consider a staff workflow where staff prepares drafts and owner approves internally before Affario review.
- Add mobile shortcuts later for quick edit, quick submit, or quick preview.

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
- Offer cards show image thumbnails or `بدون صورة`.
- Offer cards show status, discount, dates, category/subcategory fallback, and scope.
- Readiness indicators appear and are understandable.
- Collapsible groups appear by status.
- Group headers show title and count.
- Groups open and close.
- Top dashboard filters still work.
- Owner edit/submit buttons still follow existing rules.
- Staff remains read-only.
- Pending review remains locked.
- Mobile width has no horizontal scrolling or broken card layout.

## Scope Compliance

Confirmed not modified:

- `backend`
- `apps/user_app`
- `apps/admin_panel`
- database schema/migrations

No destructive command was used.

## Final Recommendation

ACCEPT Sprint 6.1E-Polish after manual browser verification confirms grouped cards, mobile layout, and existing offer actions still work.
