# Sprint 6.1E — Offer Image Upload

## Overall Status

PASS pending manual browser verification.

This patch adds a focused one-image upload flow for merchant offer edit forms. It uses the existing backend media endpoints and does not add image galleries, cropping, camera capture, admin review UI, database schema changes, or new packages.

## Files Changed

- `apps/merchant_panel/src/lib/api.ts`
- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1E_IMAGE_UPLOAD_REPORT.md`
- `backend/src/merchant/merchant-api.service.ts`

Backend was touched only to return saved offer image fields from existing merchant offer responses, so reopening an offer can show the saved image.

## Existing Backend Media Endpoints Inspected

Inspected existing backend endpoints:

- `POST /media/uploads`
- `PATCH /merchant/offers/:id/media`

No new media backend was created.

## Endpoints Used

Upload:

```http
POST /media/uploads
Content-Type: multipart/form-data
Authorization: Bearer <accessToken>
```

Form fields:

- `file`: one uploaded image file
- `purpose`: `offer_image`

Upload response data used:

- `id`
- `purpose`
- `mimeType`
- `sizeBytes`
- `imageUrl`
- `createdAt`

Attach:

```http
PATCH /merchant/offers/:id/media
Authorization: Bearer <accessToken>
Content-Type: application/json
```

Body:

```json
{
  "imageId": "<uploaded media id>"
}
```

Attach response:

- merchant offer response with `imageId` and `imageUrl`

## Backend Change Needed

The backend already had upload and attach endpoints. A small response mapping fix was needed because normal merchant offer list/detail responses did not include the saved offer image.

`GET /merchant/offers`, `GET /merchant/offers/:id`, create/update responses, and media attach responses now include:

- `imageId`
- `imageUrl`

The values are read from the latest uploaded `deal_images` row for the offer.

## Existing Editable Offer Flow

For existing draft/rejected offers:

1. Merchant owner selects one image.
2. The form shows a local preview.
3. Clicking `رفع الصورة` uploads to `POST /media/uploads` with `purpose=offer_image`.
4. The returned media `id` is attached with `PATCH /merchant/offers/:id/media`.
5. The form updates the loaded offer and shows the saved image URL.

Allowed local file types:

- `image/jpeg`
- `image/png`
- `image/webp`

## New Offer Page Behavior

The backend requires an offer ID before media can be attached. The new-offer page therefore does not attempt temporary uploads.

The form shows:

- `احفظ المسودة أولاً ثم أضف الصورة.`

After saving a draft, the merchant can reopen/edit it and attach an image.

## Existing Saved Image Display

The form resolves `imageUrl` defensively:

- absolute `http://` or `https://` URLs are used as-is
- `/uploads/...` URLs are resolved against the configured API base URL
- missing image URLs show a simple empty state

## Staff / Read-Only Behavior

Staff users cannot upload or change offer images because the upload controls follow the existing `isReadOnly` logic.

## Pending Review Lock Behavior

Pending review and other locked offer statuses cannot upload or change images because upload controls are disabled when the offer is not editable.

## Mobile Responsiveness

The image section reuses existing form card styles and adds only small preview/input styles:

- preview width stays within the card
- no horizontal scrolling is introduced
- file picker and upload buttons remain tap-friendly

## Existing Behavior Preserved

By code path:

- save draft still uses the existing create/update offer flow
- submit-for-review endpoint behavior was not changed
- branch selection/clearing was not changed
- category/subcategory behavior was not changed
- subcategory persistence was not changed
- store-category backend validation was not changed
- dashboard filters were not changed

## Commands Run

No build, lint, tests, dev servers, Prisma commands, browser verification, or destructive commands were run.

Only scoped read-only inspection/search commands were run to inspect existing endpoint shapes and form/API code. Manual verification is left to the user.

## Known Limitations / TODOs

- New offers must be saved as drafts before images can be attached.
- Only one image is supported.
- No cropping, moderation, quality scoring, or gallery management is included.
- Backend file size and MIME enforcement remain the existing media API responsibility.

## UX/Product Opportunities

- Consider requiring an image before submit-for-review later.
- Consider clearer merchant image guidelines and examples.
- Consider admin review flags for blurry, low-quality, or irrelevant images.
- Decide future user-app offer card aspect ratio before enforcing dimensions.
- Add a merchant-facing preview before submit-for-review to reduce mistakes.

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

Manual acceptance checks:

- Owner login still works.
- Dashboard still loads.
- Owner can open a draft/rejected offer edit form.
- Image section appears.
- Owner can select one image.
- Local preview appears.
- Owner can upload and attach the image.
- Reopening the offer shows the saved image.
- Owner can change the image for draft/rejected offers.
- Staff cannot upload/change image.
- Pending review offers cannot upload/change image.
- Save draft and submit-for-review still work for valid offers.
- Branch behavior, category restriction, subcategory persistence, backend store-category validation, and dashboard filters still work.

## Scope Compliance

Confirmed not modified:

- `apps/user_app`
- `apps/admin_panel`
- database schema/migrations

No destructive command was used.

## Final Recommendation

ACCEPT Sprint 6.1E after manual browser verification confirms image upload, attach, reopen, and locked/read-only behavior.
