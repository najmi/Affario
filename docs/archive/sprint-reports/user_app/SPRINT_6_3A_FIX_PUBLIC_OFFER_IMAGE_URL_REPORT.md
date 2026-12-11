# Sprint 6.3A-Fix - Public Offer Image URL Mapping

## Overall Status

PASS - focused User App mapping patch applied. Manual browser/APK verification is left to the user as requested.

## Files Changed

- `apps/user_app/lib/core/api/public_api_models.dart`
- `apps/user_app/lib/core/api/image_url_helper.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_6_3A_FIX_PUBLIC_OFFER_IMAGE_URL_REPORT.md`

## Public API Image Field Found

Backend public offer responses expose:

- `imageId`
- `imageUrl`

Read-only inspection also showed the backend public mapper reads the latest uploaded `dealImage` and returns `imageUrl` from that record.

## Whether Backend Change Was Needed

No backend change was made.

The public API already has an offer image field. The fix was kept in the User App mapping layer so public offer cards and detail sheets can consume the returned image URL more defensively.

## User App Image Mapping Fix

`PublicOffer.fromJson` now accepts the existing top-level fields and common compatible image shapes:

- `imageUrl`
- `primaryImageUrl`
- `publicImageUrl`
- nested `image.imageUrl`
- nested `primaryImage.imageUrl`
- nested `media.imageUrl`
- first item in `images`

`imageId` parsing was made similarly defensive for:

- `imageId`
- `primaryImageId`
- nested image/media ids

## Relative/Full URL Handling

`ImageUrlHelper.resolve` still:

- returns `null` for empty values
- preserves `http://` and `https://` URLs
- resolves `/uploads/...` against `AFFARIO_API_BASE_URL`

It now also resolves safe relative paths such as:

- `uploads/...`
- `media/files/...`

It rejects obvious unsafe/internal path-like values:

- Windows backslash paths
- `file:` URLs
- paths containing `..`

## Card Image Behavior

Offer cards already use `deal.imageUrl` with `Image.network`. With the mapping fix, public offer images should reach:

- Home offer cards
- Offers tab cards
- Store detail offer cards

Existing placeholder/gradient behavior remains when no image exists or image loading fails.

## Bottom Sheet Image Behavior

The offer detail bottom sheet already maps public offer detail through `offerToMock` and renders `deal.imageUrl`. With the mapping fix, detail images should display when the public offer detail response includes a usable image URL.

Existing placeholder behavior remains on missing or failed images.

## Placeholder Behavior Preserved

Yes. No placeholder widgets were removed or redesigned.

## Public Filtering Preserved

Yes. No public offer filtering, category filtering, or publishing-rule logic was changed.

## Commands Run

Read-only inspection commands only:

- `Get-Content` on User App API/model/image helper files
- `rg` searches for image mapping usage
- `Select-String`/`Get-Content` read-only backend inspection for public offer image fields
- `git diff`/`git status` attempts for scope inspection

No build, lint, test, dev server, browser, emulator, or APK commands were run.

## Known Limitations / TODOs

- Manual verification should confirm the actual backend response image field for a newly uploaded, approved public offer.
- If a future backend response uses a different image shape, add that field to `PublicOffer.fromJson` rather than changing widgets.
- Some unrelated older user-visible Arabic mojibake strings still exist in other User App files and should be handled in a separate text cleanup sprint if still visible.

## UX / Product Opportunities

- Add a lightweight image loading shimmer later.
- Add a consistent fallback store/offer image per category later.
- Consider backend-provided responsive image sizes when production storage/CDN is introduced.

## Manual Verification Steps

1. Start backend.
2. Start User App with `--dart-define=AFFARIO_API_BASE_URL=http://localhost:3000`.
3. Open the public offers tab.
4. Confirm an offer with uploaded merchant image shows the real image on the card.
5. Tap the offer.
6. Confirm the offer detail bottom sheet shows the same real image.
7. Confirm offers without images still show the existing placeholder.
8. Confirm public filtering still works.

## Scope Compliance

- `apps/merchant_panel`: not modified.
- `apps/admin_panel`: not modified.
- `backend`: not modified.
- `database`: not modified.
- No destructive commands were run.
- Product spelling remains Affario.

## Final Recommendation

Manual verify the User App against the running backend. If the public API response includes `imageUrl`, this patch should allow the image to render in offer cards and detail sheets.
