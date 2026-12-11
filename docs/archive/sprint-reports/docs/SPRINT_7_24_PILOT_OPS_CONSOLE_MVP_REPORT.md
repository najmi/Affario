# Sprint 7.24 - Pilot Ops Console MVP

## Overall Status

**PASS WITH MVP LIMITATIONS**

Implemented a minimal pilot operations workflow:

- internal Affario Ops Console at `apps/admin_panel` route `/pilot-ops`
- merchant intake form at `apps/merchant_panel` route `/intake`
- protected backend ops APIs under `/pilot-ops`
- public merchant intake APIs under `/pilot-intake`
- separate offer submission persistence via a new minimal Prisma model

This is not a full Admin Panel or full Merchant Panel.

## Files Changed

### Backend

- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20260707090000_pilot_offer_submissions/migration.sql`
- `backend/src/app.module.ts`
- `backend/src/pilot-ops/dto/pilot-ops.dto.ts`
- `backend/src/pilot-ops/pilot-ops.controller.ts`
- `backend/src/pilot-ops/pilot-ops.module.ts`
- `backend/src/pilot-ops/pilot-ops.service.ts`

### Admin Panel

- `apps/admin_panel/src/lib/api.ts`
- `apps/admin_panel/src/app/pilot-ops/page.tsx`
- `apps/admin_panel/src/app/globals.css`

### Merchant Panel

- `apps/merchant_panel/src/lib/api.ts`
- `apps/merchant_panel/src/app/intake/page.tsx`
- `apps/merchant_panel/src/app/globals.css`

### Docs

- `docs/archive/sprint-reports/docs/SPRINT_7_24_PILOT_OPS_CONSOLE_MVP_REPORT.md`

## Existing Structure Found

Backend:

- NestJS backend with global JWT auth guard, roles guard, permissions guard
- Prisma/PostgreSQL data layer
- existing `Store`, `Deal`, `Category`, `City`, `Area`, `StoreRequest`, `StoreRequestSubmission`, and `StoreRequestNote` models
- existing public browsing APIs remain under `/public`
- existing admin offer review APIs remain under `/admin/offers`

Panels:

- `apps/admin_panel` is an existing Next.js internal panel and was chosen for the Ops Console
- `apps/merchant_panel` is an existing Next.js merchant-facing panel and was chosen for merchant intake

## Schema / Model Changes

Added one minimal table/model:

- `PilotOfferSubmission` mapped to `pilot_offer_submissions`

Purpose:

- store merchant-submitted offer information separately from real published `Deal` records
- keep submissions from appearing in the User App until Affario team creates/publishes a real offer

No public browsing API contract changed.

## Migration

Added migration:

- `20260707090000_pilot_offer_submissions`

Migration status: **PASS**

## Ops Security Approach

Internal ops APIs use existing backend JWT auth and roles:

- `/pilot-ops/*` requires authenticated `super_admin` or `admin`

Merchant intake APIs are public by design:

- `/pilot-intake/references`
- `/pilot-intake/store-submissions`
- `/pilot-intake/offer-submissions`

Public intake creates pending submissions only. It cannot publish stores or offers.

## Backend APIs Added

Internal:

- `GET /pilot-ops/dashboard`
- `GET /pilot-ops/references`
- `GET /pilot-ops/stores`
- `GET /pilot-ops/stores/:id`
- `POST /pilot-ops/stores`
- `PATCH /pilot-ops/stores/:id`
- `GET /pilot-ops/offers`
- `GET /pilot-ops/offers/:id`
- `POST /pilot-ops/offers`
- `PATCH /pilot-ops/offers/:id`
- `GET /pilot-ops/submissions`
- `PATCH /pilot-ops/submissions/:type/:id`

Public intake:

- `GET /pilot-intake/references`
- `POST /pilot-intake/store-submissions`
- `POST /pilot-intake/offer-submissions`

## Ops Console Pages Added

Added one compact page:

- `apps/admin_panel/src/app/pilot-ops/page.tsx`

It includes:

- dashboard counts
- store list
- add/edit store form
- offer list
- add/edit offer form
- merchant submission list
- submission status update and internal note field

The page is reachable directly at `/pilot-ops`.

## Merchant Intake Pages Added

Added:

- `apps/merchant_panel/src/app/intake/page.tsx`

It includes:

- submit store info
- submit offer info
- Arabic success/error messages
- controlled category/city/area dropdowns
- no login requirement
- no merchant publish action

## Store Direct Creation Behavior

Affario team can create/edit stores through `/pilot-ops`.

Direct store fields:

- store name
- category
- city
- area
- address
- description
- phone
- WhatsApp
- active/inactive status

Stores are written to the real `stores` table and can appear publicly when active and when they have publishable offers.

## Offer Direct Creation Behavior

Affario team can create/edit offers through `/pilot-ops`.

Direct offer fields:

- store
- title
- discount percent
- description
- start date
- end date
- conditions
- optional image URL field in UI
- status: draft / active / paused

Direct offers are written to the real `deals` table. Active in-window offers follow existing public publishing behavior.

## Merchant Submission Behavior

Merchant store submissions:

- saved to `store_requests`
- initial status: `pending_review`
- no direct publish

Merchant offer submissions:

- saved to `pilot_offer_submissions`
- initial status: `pending_review`
- no direct publish

Success message:

- `تم استلام الطلب وسيتم مراجعته من فريق Affario`

## Review / Status Behavior

Ops Console can update submission statuses:

- `needs_edit`
- `approved`
- `rejected`
- `published`

Internal notes can be saved during status updates.

## Convert-to-Store/Offer Behavior

Deferred for this MVP.

Reason:

- direct Affario create/edit/publish flows are implemented
- conversion needs more careful mapping from free-form merchant intake data to final store/offer records
- deferring conversion avoids accidentally publishing unreviewed or incomplete merchant data

Manual flow for this sprint:

1. review merchant submission
2. copy relevant data into direct store/offer form
3. publish only after Affario review
4. update submission status

## Validation Summary

Backend DTO validation includes:

- required store name/category/city/area/address/contact for store intake
- required offer title/discount/end date/contact for offer intake
- discount percent range 1 to 90
- date validation for offers
- URL validation for optional image URL
- text length limits
- unknown fields rejected by existing global validation pipe behavior

## Category / City / Area Dropdowns

Dropdowns are loaded from backend references:

- active categories
- active cities
- active areas

The seed/category corrections from Sprint 7.23-Fix remain the source for approved category labels.

## Publishing Rules

- Merchant cannot publish directly: **confirmed**
- Merchant intake writes pending submissions only: **confirmed**
- Affario team can create active stores/offers directly: **confirmed**
- Affario team can pause/unpublish offers by changing status to `paused`: **confirmed**
- No hard delete actions were added

## Commands Run

Backend:

- `npx prisma generate`: blocked by PowerShell execution policy
- `npx.cmd prisma generate`: **PASS**
- `npx prisma migrate dev`: blocked by PowerShell execution policy
- `npx.cmd prisma migrate dev`: **PASS**
- `npm.cmd run build`: **PASS**
- `npm.cmd run lint`: **PASS**
- `npm.cmd run test`: **PASS**
- `npm.cmd run prisma:seed`: **PASS**

Panels:

- `npm.cmd run build` in `apps/admin_panel`: **PASS**
- `npm.cmd run build` in `apps/merchant_panel`: **PASS**

Non-blocking warning:

- Prisma still warns that `package.json#prisma` seed config is deprecated for Prisma 7.

## Known Limitations

- Convert submission directly into store/offer is deferred.
- Ops Console is one compact MVP page, not a full admin information architecture.
- The existing Admin Panel navigation file still contains older text from previous sprints; `/pilot-ops` is available directly.
- Public merchant intake has no rate limiting beyond existing platform behavior; production abuse controls should be added later.
- Offer image URL is accepted as text only; no upload flow was added here.
- No advanced roles/permissions beyond existing admin role protection were added.

## Manual QA Checklist

1. Start backend.
2. Open Admin Panel and login as super admin/admin.
3. Navigate to `/pilot-ops`.
4. Confirm dashboard counts load.
5. Create a store directly as Affario team.
6. Confirm store appears in Stores List.
7. Edit store category/area/status.
8. Create an offer directly for that store.
9. Publish/activate the offer.
10. Confirm offer appears in Offers List.
11. Confirm User App can see published active in-window offer/store.
12. Pause offer.
13. Confirm User App no longer shows paused offer.
14. Open Merchant Panel `/intake`.
15. Submit store info as merchant.
16. Confirm submission appears as `pending_review` in Ops Console.
17. Submit offer info as merchant.
18. Confirm offer submission appears as `pending_review`.
19. Confirm merchant-submitted data does not publish directly.
20. Change submission status to needs_edit/rejected/approved.
21. Add internal note.
22. Confirm dropdown categories use approved labels only.
23. Confirm no legacy labels.
24. Confirm no null/undefined/mojibake in the new pages.
25. Confirm backend build/tests pass.

## Scope Compliance

- No User App changes
- No User App redesign
- No Android Gradle/signing/package changes
- No APK build
- No dependency upgrades
- No payment work
- No push notification work
- No analytics dashboard
- No complex RBAC system
- No destructive deletes
- No destructive database reset
- No public API contract changes
- Product spelling remains **Affario**

## Final Recommendation

Use this as the pilot MVP operations bridge. Accept Sprint 7.24 after manual QA confirms direct Affario store/offer publishing and merchant intake review flow work end to end.
