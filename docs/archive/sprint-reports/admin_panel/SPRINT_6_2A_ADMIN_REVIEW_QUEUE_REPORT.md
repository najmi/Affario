# Sprint 6.2A - Admin Review Queue for Merchant Offers

## Overall Status

PASS WITH MANUAL VERIFICATION REQUIRED - focused Admin Panel review queue patch completed.

## Files Changed

- `apps/admin_panel/src/lib/api.ts`
- `apps/admin_panel/src/app/page.tsx`
- `apps/admin_panel/src/app/deal-reviews/page.tsx`
- `apps/admin_panel/src/components/AdminLayout.tsx`
- `apps/admin_panel/src/app/globals.css`
- `docs/archive/sprint-reports/admin_panel/SPRINT_6_2A_ADMIN_REVIEW_QUEUE_REPORT.md`
- `backend/src/admin/offers/admin-offers.service.ts`

## Existing Admin Panel Structure Found

- Admin Panel is a Next.js/React app under `apps/admin_panel`.
- Existing login page was mock-only and routed directly to `/dashboard`.
- Existing `/deal-reviews` page used mock data and did not call backend review APIs.
- Existing `AdminLayout` shell was preserved structurally, with Arabic labels corrected for the review workflow.

## Existing Backend Admin Review Endpoints Inspected

Backend routes already existed in `backend/src/admin/offers/admin-offers.controller.ts`:

- `GET /admin/offers/review-queue`
- `GET /admin/offers/:id`
- `PATCH /admin/offers/:id/approve`
- `PATCH /admin/offers/:id/reject`

All routes require admin auth and `review_deals` permission.

## Endpoints Used

- Login: `POST /auth/login`
- List pending review offers: `GET /admin/offers/review-queue?status=pending_review&limit=50`
- Offer detail: `GET /admin/offers/:id`
- Approve: `PATCH /admin/offers/:id/approve`
- Reject: `PATCH /admin/offers/:id/reject`

## Request/Response Shape Used

- API responses use `{ success, data, requestId }`.
- Review queue response uses `data.items` plus optional `data.pagination`.
- Reject request body uses `{ "reason": "..." }`.
- Admin auth uses bearer `accessToken` from `/auth/login`.

## Backend Changes Needed

A small backend response patch was added to the existing admin offer review service only.

- Added returned `subcategory` summary when `subcategoryId` exists.
- Added returned `imageId` and `imageUrl` from the first uploaded deal image.
- No schema or migration changes were made.
- No review lifecycle behavior was changed.

## Pending Review Queue Behavior

- Admin login stores the access token in browser local storage for local development refresh survival.
- The review queue loads pending review offers from the backend.
- Empty queue shows: `لا توجد عروض بانتظار المراجعة حالياً.`
- Backend/auth errors show readable Arabic error text with retry when possible.

## Offer Details Displayed

The detail panel displays:

- title
- description
- image or `بدون صورة`
- store
- branch/store scope
- category
- subcategory
- discount
- price before/after
- start/end dates
- submitted date
- terms/availability notes
- review notes when returned by backend detail
- current status

## Approve Flow

- Only pending review offers show approve/reject actions.
- Approve asks for confirmation: `هل تريد اعتماد هذا العرض ونشره؟`
- Button shows `جاري الاعتماد...` while submitting.
- On success, the queue reloads from backend and the offer is removed from the pending list or reflected by backend state.

## Reject Flow

- Rejection reason is required before calling the backend.
- Empty reason shows: `يرجى كتابة سبب الرفض.`
- Reject asks for confirmation: `هل تريد رفض هذا العرض وإرسال السبب للتاجر؟`
- Button shows `جاري الرفض...` while submitting.
- On success, the queue reloads from backend and the offer is removed from the pending list or reflected by backend state.

## Loading/Error/Empty States

- Queue loading: `جاري تحميل العروض...`
- Detail loading: `جاري تحميل التفاصيل...`
- Empty queue: `لا توجد عروض بانتظار المراجعة حالياً.`
- Network/backend error: `تعذر تحميل البيانات، حاول لاحقاً`
- Unauthorized clears local session and returns to login.

## Mobile/Responsive Handling

- Review list and detail panel stack on smaller screens.
- Offer cards avoid horizontal scrolling.
- Thumbnails and large preview images scale within their containers.
- Approve/reject actions remain tappable on mobile.
- Reason textarea remains full-width and usable.

## Admin Auth/Session Assumptions

- Uses seeded backend admin credentials documented in backend README:
  - `superadmin@affario.local` / `AffarioAdmin123!`
  - `admin@affario.local` / `AffarioAdmin123!`
- Local session stores access token in `localStorage`.
- Logout nav item clears the local token and returns to login.
- No refresh-token rotation was implemented in Admin Panel for this sprint.

## Commands Run

- Read-only inspection commands only:
  - file listing and source inspection with `rg`/`Get-Content`
  - text scan for mojibake/Afario spelling in newly written admin files
- No build, lint, tests, dev server, browser verification, backend test suite, or Prisma commands were run.

## Known Limitations/TODOs

- Admin Panel only implements the review queue, offer detail, approve, and reject paths.
- No admin filters beyond backend pending-review query were added.
- No full admin analytics/dashboard work was added.
- No backend logout/refresh integration was added for Admin Panel session management.
- Existing unrelated admin mock pages still contain old mock content.

## UX/Product Opportunities

- Add admin review checklist for image quality, category correctness, date validity, discount clarity, and terms clarity.
- Add reusable rejection reason templates.
- Add user-app style offer preview before approval.
- Add audit log UI for admin decisions.
- Add filters by store, category, submitted date, and reviewer.
- Add bulk review actions after operational policy is clear.
- Notify merchant after approve/reject.
- Consider requiring an image before merchant submit-for-review.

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
6. Confirm pending offers appear.
7. Open an offer detail.
8. Approve a pending offer and confirm the queue reloads.
9. Submit another offer for review from Merchant Panel, then reject it with a reason.
10. Confirm reject without reason is blocked.
11. Check mobile/tablet width for stacked layout.

## Scope Compliance

- `apps/user_app` was not modified.
- `apps/merchant_panel` was not modified.
- Database schema/migrations were not modified.
- Backend was modified only in the existing admin offer review response mapping.
- No destructive commands were used.
- No packages were added.
- Product spelling remains Affario.

## Final Recommendation

Manual verify Sprint 6.2A. If login, pending queue, detail inspection, approve, and reject-with-reason pass against the local backend, accept Sprint 6.2A.
