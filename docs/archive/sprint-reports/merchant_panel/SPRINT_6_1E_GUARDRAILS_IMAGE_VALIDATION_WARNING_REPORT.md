# Sprint 6.1E-Guardrails — Image Validation + Unsaved Image Warning

## Overall Status

PASS pending manual verification.

This patch adds image upload guardrails and clearer image state messaging for the Merchant Panel offer form.

## Files Changed

- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `backend/src/media/media.controller.ts`
- `backend/src/media/media.service.ts`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1E_GUARDRAILS_IMAGE_VALIDATION_WARNING_REPORT.md`

## Frontend Validation Implemented

Before showing a local preview or attempting upload, the Merchant Panel now validates:

- maximum file size: `3MB`
- allowed MIME types:
  - `image/jpeg`
  - `image/png`
  - `image/webp`

Invalid images do not get a local preview and cannot be uploaded.

## Backend Media Validation Inspected

Existing backend validation already checked:

- allowed image MIME/extension combinations
- image file signature for JPEG, PNG, and WEBP

Backend validation did not enforce the requested `3MB` limit; it previously used a `5MB` upload interceptor limit.

## Backend Validation Added

Minimal backend validation was added to the existing media upload flow:

- `POST /media/uploads` Multer limit changed to `3MB`
- `MediaService` now rejects files larger than `3MB`
- `MediaService` now explicitly rejects unsupported MIME types

No new media system, storage behavior, database schema, or migration was added.

## Arabic Validation Messages

Frontend and backend now use:

- `حجم الصورة كبير. يرجى اختيار صورة لا تتجاوز 3MB.`
- `صيغة الصورة غير مدعومة. الصيغ المسموحة: JPG, PNG, WEBP.`

The selected-but-not-uploaded warning uses:

- `لديك صورة مختارة لم يتم رفعها بعد. هل تريد حفظ المسودة بدون الصورة؟`

## Invalid Image Selection Behavior

If the merchant selects an invalid image:

- previous image-selection success/error state is cleared
- invalid image error is shown
- no local preview is shown
- upload button remains disabled because no valid selected image is stored

## Selected But Not Uploaded State

The upload area now clearly distinguishes:

- saved image: `صورة محفوظة للعرض`
- selected local image: `صورة مختارة ولم يتم رفعها بعد`
- uploading: `جاري رفع الصورة...`
- uploaded successfully: `تم رفع الصورة`
- failed upload: `تعذر رفع الصورة. حاول مرة أخرى.`

When an image is selected but not uploaded, the helper says:

- `اضغط "رفع الصورة" لحفظها مع العرض.`

## Save Draft Warning

If the merchant clicks `حفظ المسودة` while a valid selected image has not been uploaded:

- browser confirmation appears
- cancelling stops save and keeps the user on the form
- selected preview remains visible
- confirming saves the draft without the image

Draft save is not blocked when no image is selected.

## Valid Upload Flow Preserved

Existing accepted flow remains:

1. Select a valid image.
2. Preview appears.
3. Click `رفع الصورة`.
4. Upload uses `POST /media/uploads`.
5. Attach uses `PATCH /merchant/offers/:id/media`.
6. Reopening the offer shows the saved image.

No auto-upload-on-save logic was added.

## Staff / Read-Only Behavior

Staff and locked offers still cannot upload or change images because the upload controls continue to follow the existing read-only logic.

## Pending Review Lock Behavior

Pending review and other non-editable statuses remain locked from image changes.

## Mobile Responsiveness

The new image state note uses compact stacked text and existing form card layout:

- helper/warning text wraps on smartphone screens
- preview remains inside the card
- file picker/upload buttons remain tap-friendly
- no horizontal scrolling is intended

## Preserved Behavior

Unchanged:

- dashboard filters/groups/cards
- owner create/edit draft/rejected offers
- owner submit-for-review
- branch selection and branch clearing
- category restriction
- backend store-category validation
- subcategory persistence
- existing valid image upload/reopen behavior

## Commands Run

No build, lint, tests, dev server, browser verification, Prisma command, or destructive command was run.

Only scoped read-only inspection/search commands were run to inspect existing upload validation and confirm the focused patch. Manual verification left to user.

## Known Limitations / TODOs

- Multer file-size-limit errors may still use the framework's default envelope before the service receives oversized files.
- No image compression, resizing, thumbnail generation, or aspect-ratio enforcement was added.
- New offer temporary image upload remains intentionally unsupported until an offer ID exists.

## UX/Product Opportunities

- Require image before submit-for-review.
- Auto-upload selected image before save in a future sprint.
- Backend image compression.
- WEBP conversion.
- Backend thumbnail generation for dashboard/user app.
- Recommended aspect ratio enforcement.
- Offer preview before submit-for-review.
- Admin review flags for poor image quality.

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

- valid JPG/PNG/WEBP under 3MB can be selected and uploaded
- files over 3MB are rejected before upload
- unsupported file types are rejected before upload
- selected-but-not-uploaded state is clear
- save draft with selected-but-not-uploaded image shows confirmation
- cancelling confirmation keeps the user on the form
- confirming saves draft without image
- upload/attach/reopen behavior still works
- staff and pending review offers cannot change images
- dashboard cards/groups still work

## Scope Compliance

Confirmed not modified:

- `apps/user_app`
- `apps/admin_panel`
- database schema/migrations

No destructive command was used.

## Final Recommendation

ACCEPT Sprint 6.1E-Guardrails after manual verification confirms validation, warning, and valid upload behavior.
