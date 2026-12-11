# Sprint 6.1G — Merchant Offer Form Priority + Save Draft With Image

## Overall Status

PASS for the focused Merchant Panel patch.

The offer image section now appears near the top of the offer form, and new offers can be saved with a selected image in one flow.

## Files Changed

- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1G_OFFER_FORM_PRIORITY_SAVE_WITH_IMAGE_REPORT.md`

## Backend Changes

No backend changes were needed.

The existing APIs were enough:

- `POST /merchant/offers`
- `POST /media/uploads`
- `PATCH /merchant/offers/:id/media`

No database schema or migration changes were made.

## Image Section Layout

- Moved `صورة العرض` near the top of the form, before the main offer fields.
- Removed the old rendered copy that told merchants to save the draft first.
- New-offer copy now explains that the image can be selected now and will be saved with the draft.
- Existing-offer copy explains that the merchant can select and upload an image directly.

## New-Offer Image Selection

- Merchant owner can select a valid image before the offer has an id.
- The selected image uses the existing local preview behavior.
- The file picker is no longer tied to `isEdit`.
- Immediate upload is still only available for existing offers with an id.

## Save Draft + Upload + Attach Flow

When saving a new offer with a selected image:

1. Create draft offer with `POST /merchant/offers`.
2. Read the created offer id from the response.
3. Upload selected image with `POST /media/uploads`.
4. Attach uploaded media with `PATCH /merchant/offers/:id/media`.
5. Clear local selected image state.
6. Navigate to the new offer edit page after successful attach.

If no image is selected, the existing save-draft flow remains unchanged.

## Success Behavior

After create/upload/attach succeeds, the app navigates to:

- `/deals/:id/edit`

This keeps the newly created offer accessible and lets the saved image load through the existing edit page behavior.

## Failure Handling

- If offer creation fails, image upload is not attempted.
- If offer creation succeeds but image upload fails, the draft is not lost and a partial-success message is shown.
- If image upload succeeds but attach fails, the draft is not lost and a partial-success message is shown.
- No automatic retry loop was added.
- Save/upload buttons remain disabled through the existing saving/uploading state.

## Existing Offer Behavior

- Existing draft/rejected offer image upload still uses the existing upload button.
- Existing selected-but-unuploaded image warning remains for edit mode.
- Rejected offer editing remains available for merchant owner.
- Pending-review offers remain locked.
- Staff remains read-only.
- Submit-for-review behavior was not changed.

## Commands Run

Read-only inspection commands only:

- Inspected `apps/merchant_panel/src/components/OfferDraftForm.tsx`.
- Inspected `apps/merchant_panel/src/lib/api.ts`.

No build, lint, tests, dev server, backend command, Prisma command, browser verification, or destructive command was run.

## Known Limitations / TODOs

- Partial-success messages stay on the current form; manual navigation may be needed if image upload/attach fails after the draft is created.
- Image is still optional for draft save and submit-for-review.
- No image crop, compression, or gallery behavior was added.

## UX/Product Opportunities

1. Require image before submit-for-review later.
2. Image cropping/aspect-ratio guidance later.
3. Automatic image compression or WebP conversion later.
4. Image quality checklist before submit.
5. Offer preview before submit-for-review.
6. Auto-save draft later.
7. Move image upload guidance into merchant onboarding.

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

Login:

- `merchant.owner@affario.local`
- `AffarioMerchant123!`

Verify:

- New offer page shows image section near the top.
- Merchant can select an image before saving.
- Selected image preview appears before saving.
- Saving a new draft with selected image creates the offer, uploads the image, and attaches it.
- After success, the newly created offer edit page opens.
- Saving a new draft without image still works.
- Invalid image type is rejected.
- Images over 3MB are rejected.
- Existing offer image upload still works.
- Rejected offer editing still works.
- Pending-review offers remain locked.
- Staff remains read-only.
- Submit-for-review still works.

## Scope Compliance

- No Admin Panel files modified.
- No User App files modified.
- No backend files modified.
- No database schema or migration files modified.
- No packages added.
- No submit-for-review behavior changed.
- No destructive command was used.
- Affario spelling preserved.

## Final Recommendation

Accept Sprint 6.1G after manual browser verification confirms new draft save with selected image creates, uploads, attaches, and opens the new offer edit page.
