# Sprint 7.24-Fix - Merchant Login MVP + Ops Connectivity + Offer Image Data

## Overall Status

**PASS WITH MINOR MVP GAPS**

This patch fixes the key Sprint 7.24 issues:

- Ops Console uses protected backend APIs and real database data.
- Merchant intake now requires existing merchant login/session.
- Merchant can see their own submitted store/offer request statuses.
- Merchant offer submission now has start date and end date.
- Direct Affario offer creation now supports uploaded offer image data.
- Merchant offer submission now supports uploaded offer image data.
- Field-specific Arabic validation was added in the merchant intake and Ops forms.

## Files Changed

### Backend

- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20260707103000_pilot_merchant_submission_ownership/migration.sql`
- `backend/src/pilot-ops/dto/pilot-ops.dto.ts`
- `backend/src/pilot-ops/pilot-ops.controller.ts`
- `backend/src/pilot-ops/pilot-ops.module.ts`
- `backend/src/pilot-ops/pilot-ops.service.ts`

### Admin Panel

- `apps/admin_panel/src/lib/api.ts`
- `apps/admin_panel/src/app/pilot-ops/page.tsx`

### Merchant Panel

- `apps/merchant_panel/src/lib/api.ts`
- `apps/merchant_panel/src/app/intake/page.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `apps/merchant_panel/src/components/MerchantLayout.tsx`

### Docs

- `docs/archive/sprint-reports/docs/SPRINT_7_24_FIX_MERCHANT_LOGIN_OPS_VALIDATION_REPORT.md`

## Root Cause of Ops Console Connectivity Issue

The Ops Console MVP was wired to backend APIs, but manual QA could not clearly distinguish backend/auth failures from empty data. The direct forms also did not fully represent real offer image data.

Fixes:

- kept `/pilot-ops` protected by existing admin JWT auth
- preserved real backend calls for stores/offers/submissions
- added clearer form validation before requests
- kept direct store/offer lists loaded from real `stores` and `deals`

## Backend URL/Auth Summary

Admin Panel still uses:

- `NEXT_PUBLIC_AFFARIO_API_BASE_URL`
- fallback `http://localhost:3000`

Internal Ops routes remain private:

- `super_admin`
- `admin`

Merchant routes use existing merchant JWT login/session:

- `merchant_owner`
- `merchant_staff`

No internal Ops API was made public.

## Ops Console Real Data Confirmation

The Ops Console calls:

- `GET /pilot-ops/dashboard`
- `GET /pilot-ops/stores`
- `GET /pilot-ops/offers`
- `GET /pilot-ops/submissions`

These return real database rows from `stores`, `deals`, `store_requests`, and `pilot_offer_submissions`.

## Merchant Login Implementation

No second login system was added. The MVP reuses the accepted merchant auth flow:

- `/auth/login`
- existing merchant session storage in Merchant Panel
- existing seeded merchant accounts

The `/intake` page now requires a merchant session. If no session exists, it redirects to the merchant login page.

## Merchant Account / Session Behavior

Merchant session behavior is unchanged:

- session persists through existing Merchant Panel storage
- logout remains unchanged
- wrong credentials still fail through existing backend auth

Merchant submissions are now linked to `merchantUserId`, so merchants only see their own intake status rows.

## Merchant Dashboard Pages Added / Updated

Updated Merchant Panel:

- `/intake`
- nav link: `إرسال البيانات`

The page includes:

- store submission form
- offer submission form
- status list for own submissions
- public note display
- uploaded offer image reference display

## Merchant Status/Edit Behavior

Implemented:

- merchant sees own store/offer submissions
- merchant sees safe status labels
- merchant sees public notes from Ops

MVP gap:

- full in-place edit/resubmit of an existing submission is not implemented yet
- merchant can submit a corrected new request, while Ops can mark the previous request as `needs_edit`, `rejected`, `approved`, or `published`

## Offer Start Date Changes

Added/confirmed:

- merchant offer form includes start date and end date
- Ops direct offer form includes start date and end date
- backend validates date window for direct offers
- merchant panel validates end date is not before start date
- Ops panel validates end date is not before start date

## Validation Error Improvements

Merchant intake now shows field-specific Arabic errors such as:

- `اسم المتجر مطلوب`
- `الفئة مطلوبة`
- `المدينة مطلوبة`
- `المنطقة مطلوبة`
- `اسم التواصل مطلوب`
- `رقم الهاتف أو واتساب مطلوب`
- `عنوان العرض مطلوب`
- `نسبة الخصم مطلوبة`
- `نسبة الخصم يجب أن تكون بين 1 و 90`
- `تاريخ بداية العرض مطلوب`
- `تاريخ نهاية العرض مطلوب`
- `تاريخ نهاية العرض يجب ألا يكون قبل تاريخ البداية`
- `الصورة يجب أن تكون ملف صورة صالح`
- `حجم الصورة أكبر من الحد المسموح`

Ops direct store/offer forms also validate required fields, discount range, date order, and image file type/size before submitting.

## Offer Image Upload Implementation

Uses existing backend media upload pipeline:

- `POST /media/uploads`
- purpose: `offer_image`
- local storage under backend uploads path
- safe generated filenames
- media asset stored in `media_assets`

No cloud storage was added.

## Image Is Part of Offer Data

Direct Affario offers:

- Ops uploads image through `/media/uploads`
- image ID is passed in `POST/PATCH /pilot-ops/offers`
- backend links the uploaded media into `deal_images`
- public API can return `imageUrl` through existing offer image behavior

Merchant offer submissions:

- merchant uploads image through `/media/uploads`
- image ID is passed in `POST /pilot-merchant/offer-submissions`
- backend stores `mediaAssetId` and `imageUrl` on `pilot_offer_submissions`
- image is visible to Ops as offer submission data

## Storage Path / File Rules

Existing media rules apply:

- allowed: JPEG, PNG, WEBP
- max size: 3MB
- local storage
- generated safe filename
- public URL path returned as `/uploads/...`

## Direct Affario Offer Image Upload

Implemented in `/pilot-ops`.

Affario team can upload an image file while creating/editing a direct real offer. The image is linked to the real offer image table.

## Merchant Offer Image Upload

Implemented in `/intake`.

Merchant can upload an optional offer image file as part of the logged-in submission flow. It does not publish automatically.

## Publishing Real Offer With Uploaded Image

Direct Affario-created active offers use the real `DealImage` record and should be compatible with the existing public offer image response.

Merchant-submitted images remain attached to the submission until Affario manually creates/publishes a real offer. Conversion is still deferred.

## User App Image Compatibility

No User App API contract changed.

If an active offer has a linked `deal_images` row, the existing public API can expose `imageUrl` for User App cards/details.

## Ops Console Submission Improvements

Ops Console now shows:

- merchant submission type
- title
- contact
- status
- start/end dates for offer submissions
- uploaded image preview/reference
- public note
- internal note input
- public note input

## Public/Private Note Behavior

Implemented:

- `internalNotes` for Ops use
- `publicNote` stored and shown to merchant in status view

## Store Logo/Image Behavior

Deferred.

This sprint focuses offer-level images only. Store logo/cover upload remains outside this MVP fix.

## Merchant UX Feedback

Deferred to Sprint 7.25.

Reason: this patch prioritized login, submission ownership, validation, start date, and offer image data. No analytics/survey system was added.

## Merchant Publishing Guard

Confirmed:

- merchant can submit store/offer data
- merchant can upload offer images for review
- merchant cannot activate/publish offers directly through pilot intake
- merchant cannot access `/pilot-ops`

## Affario Direct Publishing

Confirmed:

- Affario team can create/edit stores directly
- Affario team can create/edit active or paused offers directly
- Affario team can upload offer image directly
- this does not depend on merchant submissions

## Commands Run

Backend:

- `npx.cmd prisma migrate dev`: **PASS**
- `npx.cmd prisma generate`: initial standalone run hit a transient Windows file-lock rename error, but `migrate dev` generated Prisma Client successfully
- `npm.cmd run build`: **PASS**
- `npm.cmd run lint`: **PASS**
- `npm.cmd run test`: **PASS**
- `npm.cmd run prisma:seed`: **PASS**

Panels:

- `npm.cmd run build` in `apps/admin_panel`: **PASS**
- `npm.cmd run build` in `apps/merchant_panel`: **PASS**

## Known Limitations

- Full in-place edit/resubmit for merchant submissions is not implemented yet.
- Convert submission directly into real store/offer remains deferred.
- Merchant UX feedback prompt is deferred.
- Store logo/cover upload remains deferred.
- Existing older panel files outside the touched pages still contain historical mojibake text; newly touched fix pages were scanned clean.

## Manual QA Checklist

1. Start backend.
2. Start admin panel.
3. Open `/pilot-ops`.
4. Confirm dashboard uses real backend counts.
5. Confirm stores list shows database stores.
6. Confirm offers list shows database offers.
7. Create direct store as Affario team.
8. Create direct offer with start date and end date.
9. Upload image for direct offer.
10. Publish/activate offer.
11. Confirm User App can see published offer.
12. Confirm published offer image appears if supported.
13. Pause offer and confirm User App no longer shows it.
14. Start merchant panel.
15. Login as merchant.
16. Open `/intake`.
17. Confirm merchant status list loads.
18. Submit store request as logged-in merchant.
19. Submit offer request with start/end date.
20. Upload valid offer image.
21. Submit invalid image and confirm clear error.
22. Submit invalid discount and confirm clear error.
23. Submit end date before start date and confirm clear error.
24. Confirm merchant sees own submissions/status.
25. Confirm merchant cannot see other merchants' submissions.
26. Confirm merchant cannot publish directly.
27. Open Ops Console submissions.
28. Confirm merchant submission appears.
29. Confirm uploaded offer image reference/preview appears.
30. Confirm offer start/end dates appear.
31. Update status to needs_edit with public note.
32. Confirm merchant sees needs_edit/public note.
33. Update status to approved/rejected/published.
34. Confirm merchant sees safe status.
35. Confirm Affario can still create/publish without merchant.
36. Confirm no null/undefined/mojibake/raw JSON in the touched pages.
37. Confirm backend build/tests pass.
38. Confirm admin/merchant panel builds pass.

## Scope Compliance

- No User App changes
- No User App redesign
- No Android changes
- No APK build
- No payments
- No push notifications
- No analytics dashboard
- No dependency upgrades
- No destructive reset
- No public User App API contract changes
- Sprint 7.23 category accuracy preserved
- Product spelling remains **Affario**

## Final Recommendation

Accept this fix as the Pilot Merchant Login MVP foundation after manual QA confirms logged-in merchant submission/status flow and Ops direct image publishing work end to end. Schedule in-place merchant edit/resubmit and conversion automation as the next focused pilot polish sprint.
