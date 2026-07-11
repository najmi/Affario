# Sprint 4.6 Media Uploads Report

## A. Overall Status

Status: PASS WITH MINOR GAPS.

Sprint 4.6 implements secure local image uploads, merchant store and offer
media linking, public image URLs, validation, throttling, audit records, and
regression coverage using the existing Affario media schema.

## B. Files Changed

Backend source:

- `src/app.module.ts`
- `src/main.ts`
- `src/abuse-protection/abuse-protection.service.ts`
- `src/media/dto/media.dto.ts`
- `src/media/local-media-storage.service.ts`
- `src/media/media.controller.ts`
- `src/media/media.module.ts`
- `src/media/media.service.ts`
- `src/merchant/merchant-api.controller.ts`
- `src/merchant/merchant-api.module.ts`
- `src/merchant/merchant-api.service.ts`
- `src/public-api/public-api.module.ts`
- `src/public-api/public-api.service.ts`

Dependencies and local storage:

- `package.json`
- `package-lock.json`
- `.gitignore`
- `uploads/.gitkeep`

Tests and documentation:

- `tests/e2e/app.e2e-spec.ts`
- `README.md`
- `SPRINT_4_6_MEDIA_UPLOADS_REPORT.md`

## C. Database And Schema

No Prisma schema migration was required.

Reused approved models and fields:

- `MediaAsset`
- `Store.logoImageId`
- `Store.coverImageId`
- `DealImage.mediaAssetId`

`DealImage` is used as the single MVP primary offer image record. This avoids
adding a duplicate `primaryImageId` field.

## D. Storage Strategy

Local development storage:

- Files are written under `backend/uploads`.
- Filenames are generated UUIDs with controlled extensions.
- Original filenames are metadata only.
- Files are served from `/uploads/<generated-name>`.
- Public API responses never contain absolute machine paths or `storageKey`.

`MediaStorage` provides the abstraction boundary for a future S3-compatible
adapter.

## E. Endpoints Implemented

- `POST /media/uploads`
- `PATCH /merchant/store/media`
- `PATCH /merchant/offers/:id/media`

The upload endpoint accepts multipart fields `file` and `purpose`.

## F. Store Media Behavior

- Merchant owner can link owned `store_logo` and `store_cover` uploads.
- Merchant staff cannot mutate store media.
- Purpose mismatch returns a validation error.
- Media uploaded by another merchant cannot be linked.
- The endpoint always resolves the authenticated merchant's assigned store,
  preventing cross-store target selection.
- `store_media_updated` is audited.

## G. Offer Media Behavior

- Merchant owner can link an owned `offer_image` to an owned offer.
- Cross-merchant offer IDs return not found.
- Purpose mismatch is rejected.
- Media from another merchant is rejected.
- Offer media changes are allowed only for `draft` and `rejected`.
- `pending_review` media changes return conflict.
- Existing `DealImage` rows are replaced to maintain one MVP primary image.
- `offer_media_updated` is audited.

## H. Public Image URLs

Updated:

- `GET /public/home`
- `GET /public/offers`
- `GET /public/offers/:id`
- `GET /public/stores`
- `GET /public/stores/:id`

Store fields:

- `logoImageId`
- `logoImageUrl`
- `coverImageId`
- `coverImageUrl`

Offer fields:

- `imageId`
- `imageUrl`

Missing images return `null`. Public responses do not expose storage keys,
original server paths, uploader records, or internal review data.

## I. Security And Validation

- Allowed MIME types: JPEG, PNG, WebP.
- Maximum size: 5 MB.
- MIME, extension, and image magic bytes are checked.
- SVG, GIF, text, executables, and unknown formats are rejected.
- Unauthenticated uploads return 401.
- Normal users return 403.
- Invalid purpose returns 400.
- Oversized files return 413.
- Generated names prevent path traversal and filename collisions.

## J. Abuse Protection

Process-local rolling limits apply by:

- authenticated uploader ID
- request IP address

Distributed Redis-backed throttling remains production work.

## K. Audit Events

Verified:

- `media_uploaded`
- `store_media_updated`
- `offer_media_updated`

Audit metadata includes actor ID/role in safe JSON metadata, entity type and
ID, purpose/link values, request ID, IP address, and user agent.

## L. Verification Results

- Prisma generate: PASS.
- Prisma migrate dev: PASS, schema already synchronized.
- Prisma db seed: PASS.
- Build: PASS.
- Lint: PASS.
- Unit tests: PASS, 4 suites and 7 tests.
- E2E tests: PASS, 1 suite and 12 tests.

Media e2e verification includes:

- valid JPEG, PNG, and WebP uploads
- unauthenticated 401
- normal-user 403
- invalid purpose/type rejection
- oversized 413
- safe upload response
- store logo/cover linking
- uploader ownership denial
- offer purpose and ownership checks
- pending-review edit denial
- public store/offer image URLs
- audit events

Sprint 4.1 through Sprint 4.5 regression scenarios remain passing.

## M. Smoke Check Results

Automated HTTP multipart smoke through the e2e application: PASS.

The final standalone compiled-server multipart command was not executed because
the Codex command environment reached its execution quota before the command
started. No manual result is claimed for that additional check.

## N. Scope Compliance

- No Flutter user app files modified.
- No Merchant Panel UI files modified.
- No Admin Panel UI files modified.
- Product spelling remains Affario with double f.

## O. Known Gaps

- Production S3-compatible storage adapter is not implemented.
- CDN integration is not implemented.
- Image resizing, cropping, thumbnails, EXIF processing, moderation, and bulk
  upload are deferred.
- Width and height extraction is deferred.
- Dedicated admin store/offer media-linking routes are deferred.
- Upload throttling requires distributed storage before scaled production.
- Prisma `package.json#prisma` deprecation warning remains non-blocking and
  should be handled before Prisma 7.
- Standalone compiled-server multipart smoke remains to be rerun when command
  execution quota is available.

## P. Final Recommendation

ACCEPT Sprint 4.6 with the noted standalone smoke-check limitation.
