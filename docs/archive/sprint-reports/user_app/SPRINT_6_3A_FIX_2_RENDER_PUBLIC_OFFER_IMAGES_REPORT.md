# Sprint 6.3A-Fix-2 - Render Public Offer Network Images in Cards and Details

## Overall Status

PASS - focused User App rendering patch applied. Manual verification is left to the user.

## Files Changed

- `apps/user_app/lib/core/widgets/affario_network_image.dart`
- `apps/user_app/lib/core/widgets/deal_card.dart`
- `apps/user_app/lib/core/widgets/home_deal_card.dart`
- `apps/user_app/lib/features/deals/deal_details_sheet.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_6_3A_FIX_2_RENDER_PUBLIC_OFFER_IMAGES_REPORT.md`

## Exact Image Rendering Path Found

Public model:

- `PublicOffer.fromJson` reads `imageUrl` from the public API response.
- Sprint 6.3A-Fix already made this parsing defensive for top-level and nested image fields.

Adapter:

- `offerToMock()` in `public_browsing_adapters.dart` maps `PublicOffer.imageUrl` to `MockDeal.imageUrl`.
- It normalizes the URL through `ImageUrlHelper.resolve()`.
- A backend value like `/uploads/file.jpg` becomes `http://localhost:3000/uploads/file.jpg` when `AFFARIO_API_BASE_URL=http://localhost:3000`.

Card widget:

- Offers tab cards use `DealCard`.
- Home featured/latest offer cards use `HomeDealCard`.
- Both now render through `AffarioNetworkImage`.

Bottom sheet:

- `DealDetailsSheet` passes `deal.imageUrl` into `_HeroImage`.
- `_HeroImage` now renders through `AffarioNetworkImage`.

## Where imageUrl Was Lost or Ignored

The image URL was not lost in the model or adapter path. The card/detail widgets were using `Image.network`, but local Flutter Web rendering can still fail and immediately show the existing fallback when loading localhost upload images.

The fix keeps the same path but uses a shared image renderer with Flutter Web's HTML fallback strategy.

## Adapter Changes

No adapter behavior was changed in this patch.

Existing behavior remains:

- public `imageUrl` is normalized by `ImageUrlHelper.resolve`
- card/detail models receive the normalized full URL
- raw `/uploads/...` is not shown as visible text

## Card Rendering Changes

`DealCard` and `HomeDealCard` now use `AffarioNetworkImage`.

Behavior:

- if `deal.imageUrl` exists, render the network image
- cover the existing image area with `BoxFit.cover`
- preserve rounded corners through the existing clipped container
- preserve discount badges and visual placeholder style
- preserve fallback on image load failure

## Bottom Sheet Rendering Changes

The offer detail hero image now uses `AffarioNetworkImage`.

Behavior:

- if `deal.imageUrl` exists, render the network image
- preserve the existing bottom sheet layout
- preserve badge/share/favorite controls
- preserve placeholder on missing or failed image

## URL Normalization Behavior

The app uses the existing `ImageUrlHelper.resolve()` path.

Supported:

- `http://...`
- `https://...`
- `/uploads/...`
- `uploads/...`

Unsafe local-looking paths remain rejected by the helper.

## Placeholder / Error Fallback Behavior

Preserved.

Offers without images still show the existing gradient/placeholder. If a network image fails, the same placeholder appears instead of broken UI.

## Public Filtering Preserved

Yes. No public filtering, publishing rules, category filters, API methods, or public browsing state logic were changed.

## Commands Run

Read-only inspection commands:

- `Get-Content`
- `rg`
- `Select-String`

One scoped local file repair command was run:

- a short Python script rewrote only the `_HeroImage` class in `apps/user_app/lib/features/deals/deal_details_sheet.dart`

Reason: the existing mojibake text made a normal block patch brittle after a partial replacement. No backend, build, test, dev server, emulator, APK, Prisma, or destructive command was run.

## Known Limitations / TODOs

- Manual verification should confirm Flutter Web now renders the direct `/uploads/...` image.
- If the backend later adds thumbnails, the app should prefer thumbnail URLs for list cards.
- Some unrelated older mojibake UI text remains in the detail sheet and should be cleaned in a separate text-only sprint.

## UX/Product Opportunities

1. Use consistent image aspect ratio guidance for merchant offer images.
2. Add backend-generated thumbnails later for faster list rendering.
3. Add a store/category fallback image when an offer has no image.
4. Add a subtle shimmer/loading state later.
5. Define image quality requirements before merchant submit-for-review.

## Manual Verification Steps

1. Start backend:
   `npm.cmd run start:dev`
2. Start User App:
   `flutter run -d chrome --dart-define=AFFARIO_API_BASE_URL=http://localhost:3000`
3. Open the public offers tab.
4. Confirm the active public offer card shows the uploaded image.
5. Tap the offer.
6. Confirm the bottom sheet shows the same uploaded image.
7. Confirm offers without images still show the gradient placeholder.
8. Confirm draft, pending, rejected, and expired offers still do not appear.

## Scope Compliance

- `backend`: not modified.
- `apps/merchant_panel`: not modified.
- `apps/admin_panel`: not modified.
- `database schema/migrations`: not modified.
- No destructive command was used.
- Affario spelling preserved.

## Final Recommendation

Manual verify in Chrome. If the public API returns `imageUrl: "/uploads/..."`, the User App card and detail image areas should now render the actual uploaded image instead of immediately falling back to the gradient placeholder.
