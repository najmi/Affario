# Sprint 6.3A — Public Approved Offers Visibility

## Overall status

PASS WITH MANUAL VERIFICATION PENDING.

The User App public browsing surfaces now rely on the existing backend public offer APIs for public-visible offers. No backend change was needed because the public API already filters through the publishing helper.

## Files changed

- `apps/user_app/lib/features/deals/deals_list_screen.dart`
- `apps/user_app/lib/features/home/home_screen.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_6_3A_PUBLIC_APPROVED_OFFERS_VISIBILITY_REPORT.md`

## Current User App data source found

- Home screen already used `PublicApiService.fetchHome()` and fallback `fetchOffers()`.
- Offer detail bottom sheet already used `PublicApiService.fetchOfferDetail(id)`.
- Store list/detail screens already used public API services.
- The main `العروض` tab still used `mockDeals`; this patch connected it to `PublicApiService.fetchOffers()`.

## Backend public APIs found / used

Used existing endpoints:

- `GET /public/home`
- `GET /public/offers`
- `GET /public/offers/:id`
- `GET /public/stores`
- `GET /public/stores/:id`

Backend implementation found:

- `backend/src/public-api/public-api.controller.ts`
- `backend/src/public-api/public-api.service.ts`
- `backend/src/offers/offer-publishing.service.ts`

## Backend changes

No backend changes were needed.

`PublicApiService` already calls `OfferPublishingService.publishableWhere()` for home, offer list, offer detail, store detail offers, and active offer counts.

## Public visibility filtering confirmed

Existing backend public filtering requires:

- `status: active`
- `startDate <= today`
- `endDate >= today`
- active store
- active category
- branch active when branch-scoped

This excludes draft, pending review, rejected, expired, paused, and future scheduled offers from public APIs.

The public offer response does not expose internal review notes, rejection reason, or raw internal status.

## User App home mapping

Home already mapped:

- `featuredOffers`
- fallback `latestOffers`
- fallback `GET /public/offers`
- category filtering through `categoryId`
- public offer detail bottom sheet

This patch aligned Home offer empty/error text:

- Loading: `جاري تحميل العروض...`
- Empty: `لا توجد عروض نشطة حالياً.`
- Error: `تعذر تحميل العروض، حاول لاحقاً.`

## User App offers tab mapping

The `العروض` tab now:

- loads offers from `GET /public/offers`
- uses `offerToMock` adapter to preserve existing card UI
- displays loading, empty, and error states
- opens `showPublicDealDetailsSheet(...)` on tap
- no longer uses `mockDeals` for the main offer list

## Offer card fields mapped

Existing adapter maps:

- title
- store name
- category
- branch/address area text
- discount label/value
- end date display
- image URL via `ImageUrlHelper`
- store/category ids for later filtering

## Offer detail / bottom sheet

Existing bottom sheet behavior is preserved.

Offer tap now uses public detail loading via:

- `showPublicDealDetailsSheet(context, deal.id, initialDeal: deal)`
- `GET /public/offers/:id`

Details remain public-safe and do not expose internal statuses or review data.

## Store page behavior

Store list/detail screens were already connected to public APIs. Store detail uses public store response offers, which are filtered through the same publishable backend logic.

No store page rebuild was done in this sprint.

## Loading / empty / error states

Offers tab:

- Loading: `جاري تحميل العروض...`
- Empty: `لا توجد عروض نشطة حالياً.`
- Error: `تعذر تحميل العروض، حاول لاحقاً.`

Home offer section uses the same empty/error wording.

## Exclusion confirmation

Public visibility is enforced by backend public API filtering, so these should not appear in User App public browsing:

- draft offers
- pending review offers
- rejected offers
- expired offers
- future scheduled offers
- inactive-store/category/branch offers

## Commands run

Read-only inspection commands only:

- `rg --files`
- `rg -n`
- `Get-Content`
- `Select-String`

No Flutter tests, backend tests, builds, dev servers, Prisma commands, or destructive commands were run. Manual verification left to user.

## Known limitations / TODOs

- Search screen still uses mock data and should be handled in a later sprint.
- Filter chips on the offers tab are still visual placeholders.
- No advanced public filtering UI was added.
- No favorites, auth, notifications, maps, or geolocation added.

## UX/Product Opportunities

1. Store page active offers connection polish.
2. Search and category filtering over real public offers.
3. Favorites persistence.
4. Nearby/location-based offers.
5. Scheduled future offers section if business wants it.
6. Public offer preview consistency with Admin Review.
7. Image quality/aspect ratio enforcement.
8. Deep linking/share for offers.

## Manual verification steps

1. Start backend.
2. Start User App.
3. Open Home and confirm public offers load.
4. Open `العروض` tab and confirm real public active offers load.
5. Confirm draft/pending/rejected/expired offers do not appear.
6. Tap an offer and confirm the public detail bottom sheet opens.
7. Confirm backend-off state shows the Arabic error state.
8. Confirm no-offer state shows the Arabic empty state.
9. Confirm Arabic RTL remains readable.

## Scope compliance

- `apps/merchant_panel` not modified.
- `apps/admin_panel` not modified.
- `backend` not modified.
- Database schema/migrations not modified.
- No packages added.
- No destructive command used.
