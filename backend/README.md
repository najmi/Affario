# Affario Backend

Current production foundation and official C:\Affario commands:
see `../operations/PRODUCTION_HANDOVER.md`. Prisma migrations are authoritative;
historical SQL migration/seed instructions below must not be used for releases.
Production start: `npm run start:prod`; migration job: `npm run prisma:deploy`.

Backend REST API workspace for the Affario user app, merchant panel, and admin
panel.

The locked backend direction is:

- NestJS.
- PostgreSQL.
- REST-first API.

Sprint 4.0B has started with a minimal NestJS backend skeleton and database
setup.

## Current structure

- `src` - NestJS source code.
- `tests` - Backend tests.
- `migrations` - Reserved for backend-managed migrations, if selected later.
- `seeds` - Reserved for backend seed helpers, if selected later.
- `docs` - Backend implementation notes.

## Local commands

Run from `backend`:

- `npm install --cache .npm-cache`
- `npm run build`
- `npm test`
- `npm run test:e2e`
- `npm run start:dev`
- `npm run prisma:generate`
- `npm run prisma:migrate`
- `npm run prisma:seed`
- `npm run db:reset`
- `npm run db:migrate`
- `npm run db:seed`

The database commands expect `DATABASE_URL` to be set.

## Docker PostgreSQL

From the project root:

```powershell
docker compose up -d
```

Development PostgreSQL settings:

- Database: `affario_db`
- User: `affario`
- Password: `affario_dev_password`
- Port: `5432`
- URL:
  `postgresql://affario:affario_dev_password@localhost:5432/affario_db?schema=public`

Use `npm run db:reset` only for local development databases. It drops and
recreates Prisma-managed schema data.

## Implemented Sprint 4.0B foundation

- NestJS app module.
- Health endpoint at `GET /health`.
- Global validation pipe with whitelist and non-whitelisted field rejection.
- Request ID middleware using `x-request-id` by default.
- Standard safe API exception filter following `ERROR_HANDLING.md`.
- PostgreSQL pool service foundation.
- Prisma schema, client service, and seed command foundation.
- Auth, permission, ownership, audit metadata placeholders for future modules.
- Swagger/OpenAPI at `GET /api/docs`.
- Registration-only controller stubs for the Sprint 4.0B smoke endpoints.

## Sprint 4.1 auth endpoints

- `POST /auth/login` - Login with an admin email or merchant email/phone and
  password.
- `POST /auth/refresh` - Rotate a refresh token and issue a new access token.
- `POST /auth/logout` - Revoke the current authenticated session.
- `GET /auth/me` - Return the current safe user profile, role, and permissions.

Use the access token as a bearer token:

```text
Authorization: Bearer <accessToken>
```

Refresh tokens are stored only as hashes in `user_sessions`. Passwords are
stored as `scrypt` hashes; plain-text passwords are never stored.

## Local auth seed accounts

`prisma/seed.ts` is development-only and refuses to run in production. Local
operators should set unique credentials through their local seed workflow; no
privileged credentials are published as defaults.

The `user` role is seeded for authorization modeling, but password login for
user accounts is not seeded yet. User App phone/OTP authentication remains
future work.

Do not use development seed accounts outside local development.

## Roles and permissions

Seeded role keys include:

- `super_admin`
- `admin`
- `merchant_owner`
- `merchant_staff`
- `user`
- Operational admin roles such as `operations_manager`, `content_reviewer`,
  `sales_agent`, `support_agent`, `marketing_manager`, and `analyst_viewer`

Seeded permissions include `view_audit_logs`, `view_analytics`, and the
approved management permissions from `SECURITY_REQUIREMENTS.md`.

Admin audit logs require:

- Role: `super_admin`, `admin`, `operations_manager`, or `analyst_viewer`
- Permission: `view_audit_logs`

## Sprint 4.2 merchant endpoints

All merchant endpoints require an authenticated merchant bearer token.
`merchant_owner` can create/update/disable branches and manage offer drafts.
`merchant_staff` can read assigned merchant data but cannot mutate branches or
offers.

- `GET /merchant/me` - Current merchant profile, assigned store, role, and
  permissions.
- `GET /merchant/store` - Assigned store profile with active branch count.
- `GET /merchant/branches` - Branches for the assigned store only.
- `POST /merchant/branches` - Create a branch for the assigned store.
- `PATCH /merchant/branches/:id` - Update an owned branch.
- `DELETE /merchant/branches/:id` - Soft-disable an owned branch by setting
  status to `inactive`.
- `GET /merchant/offers` - Offers for the assigned store only.
- `GET /merchant/offers/:id` - Owned offer detail.
- `POST /merchant/offers` - Create a draft offer.
- `PATCH /merchant/offers/:id` - Update an owned offer.
- `PATCH /merchant/offers/:id/submit` - Submit an owned draft or rejected
  offer for admin review.
- `PATCH /merchant/offers/:id/status` - Change an owned offer status within
  merchant-allowed transitions. Merchants cannot set `active`, `rejected`, or
  `expired`.

Branch create example:

```json
{
  "name": "Tripoli Main Branch",
  "cityId": "00000000-0000-4000-8003-000000000001",
  "areaId": "00000000-0000-4000-8004-000000000001",
  "address": "Tripoli demo address",
  "phone": "+218910000123"
}
```

Offer create example:

```json
{
  "title": "25% off coffee",
  "categoryId": "00000000-0000-4000-8002-000000000001",
  "subcategoryId": "00000000-0000-4000-8006-000000000001",
  "scope": "store",
  "discountType": "percentage",
  "discountValue": 25,
  "displayDiscountLabel": "25%",
  "startDate": "2026-08-01",
  "endDate": "2026-08-31"
}
```

Ownership rules:

- Merchant APIs never expose global merchant data.
- Merchant users are resolved through active `merchant_user_stores`
  assignments.
- Branches and offers must belong to the caller's assigned store.
- Cross-merchant branch/offer access returns a safe not-found response.
- Admin access to merchant resources will be added later under admin routes,
  not by bypassing merchant ownership rules.

Known Sprint 4.2 gaps:

- Image upload binary handling is future work.
- The current Prisma deal model does not persist a `subcategoryId`; the
  merchant API validates an optional `subcategoryId` against the selected
  category but does not store it until the data model adds that field.

## Sprint 4.3 admin offer review

Admin review routes require an admin bearer token with the `review_deals`
permission. The local `super_admin` and `admin` accounts have this permission.

- `GET /admin/offers/review-queue` - Paginated review queue, defaulting to
  `pending_review`.
- `GET /admin/offers/:id` - Full review detail with safe store, branch,
  category, reviewer, and review-note data.
- `PATCH /admin/offers/:id/approve` - Approve a pending offer as `active`.
- `PATCH /admin/offers/:id/reject` - Reject a pending offer with a required
  merchant-facing reason.
- `PATCH /admin/offers/:id/pause` - Pause an active or pending offer with a
  required internal reason.
- `PATCH /admin/offers/:id/resume` - Resume an unexpired paused offer as
  `active`.

Review queue filters:

- `status`
- `storeId`
- `categoryId`
- `cityId`
- `fromDate`
- `toDate`
- `page`
- `limit`

Merchant submission:

```http
PATCH /merchant/offers/<offerId>/submit
Authorization: Bearer <merchantAccessToken>
```

Approve:

```http
PATCH /admin/offers/<offerId>/approve
Authorization: Bearer <adminAccessToken>
```

Reject or pause:

```json
{
  "reason": "Offer terms need clarification"
}
```

Offer lifecycle:

```text
draft -> pending_review -> active
pending_review -> rejected
active -> paused -> active
pending_review/active/paused -> expired when endDate has passed
rejected -> pending_review after merchant corrections
```

Lifecycle rules:

- Merchants can edit only `draft` or `rejected` offers.
- Merchants submit through `/merchant/offers/:id/submit`.
- Merchants cannot activate, approve, reject, expire, or resume offers.
- Admin approval of a future-dated offer sets it to `active`; the reusable
  publishing query still excludes it until `startDate`.
- Expired offers cannot be submitted, approved, or resumed.
- Future public APIs must use the publishing helper, which requires an active,
  in-window offer, active store, active category, and active branch for
  branch-scoped offers.

Known Sprint 4.3 gaps:

- The approved data model and SQL drafts do not define `deals.subcategory_id`,
  so optional subcategory input remains validated but is not persisted.
- The approved schema does not define explicit `submitted_at` or `reviewed_at`
  columns. Queue submission time is derived from `updatedAt`, and review time
  is derived from the latest `deal_review_notes.created_at`.
- Automatic expiry runs through the reusable service during review and future
  publishing reads; a scheduled background job remains future work.

## Sprint 4.4 public user app APIs

These endpoints are public and do not require an Authorization header:

- `GET /public/home`
- `GET /public/offers`
- `GET /public/offers/:id`
- `GET /public/stores`
- `GET /public/stores/:id`
- `GET /categories`
- `GET /categories/:id/subcategories`

Public offer publishing rules:

- offer status is `active`
- `startDate` is today or earlier
- `endDate` is today or later
- store status is `active`
- category status is `active`
- branch status is `active` for branch-scoped offers

Non-publishable offer detail requests return `NOT_FOUND`.

`GET /public/offers` filters:

- `q`
- `categoryId`
- `storeId`
- `cityId`
- `areaId`
- `branchId`
- `page`
- `limit` from 1 to 100
- `sort`: `latest`, `ending_soon`, or `popular`

Search matches offer title/description, store name, and category name or slug.
Popular sorting uses the existing view, share, and save counters.

`GET /public/stores` filters:

- `q`
- `categoryId`
- `cityId`
- `areaId`
- `page`
- `limit` from 1 to 100

Example:

```http
GET /public/offers?categoryId=00000000-0000-4000-8002-000000000001&sort=ending_soon&page=1&limit=20
```

All list responses include:

```json
{
  "items": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0
  }
}
```

Known Sprint 4.4 gaps:

- `subcategoryId` filtering returns a validation error because the approved
  Deal schema does not persist `subcategory_id`.
- `lat` and `lng` are optional and validated as a pair, but distance ranking
  is deferred. City and area filtering use PostgreSQL-backed IDs.
- Home hero/banner data returns `null` until active placement media is wired
  into the user-app content model.
- View tracking and advanced search ranking remain deferred.

## Sprint 4.5 user identity and favorites

Normal user accounts use phone OTP authentication and do not have passwords.

User auth endpoints:

- `POST /user-auth/request-otp`
- `POST /user-auth/verify-otp`
- `POST /user-auth/refresh`
- `POST /user-auth/logout`
- `GET /user-auth/me`

Development OTP behavior:

- In local/development mode, `request-otp` returns `developmentOtp` for backend
  testing.
- OTP codes are stored only as HMAC hashes and expire after five minutes.
- A successful verification consumes the challenge.
- In production mode, the OTP is never returned by the API.
- External SMS delivery is not integrated yet.

Example:

```json
{
  "phone": "+218912345678"
}
```

User profile endpoints:

- `GET /users/me`
- `PATCH /users/me`

Profile updates support `name`, `preferredCityId`, and optional `areaId`.
Changing the phone number is deferred until a new-phone OTP flow is added.

Favorites:

- `GET|POST|DELETE /users/me/favorites/offers/:offerId`
- `GET|POST|DELETE /users/me/favorites/stores/:storeId`
- `GET|POST|DELETE /users/me/favorites/categories/:categoryId`

The GET routes omit the ID suffix. Adds and deletes are idempotent. Offers
must be currently publishable, stores must be active, and categories must be
active. Expired or otherwise unavailable favorite offers are excluded from
favorite lists.

Suggested stores:

- `POST /users/me/suggest-stores`
- `GET /users/me/suggest-stores`

Required practical location data:

- `cityId`
- optional `areaId`
- at least one of `address` or `notes`

Optional fields:

- `categoryId`
- `phone`
- `instagramUrl`
- `facebookUrl`
- `googleMapsUrl`

URLs are validated but Google Maps links are not parsed. Latitude and longitude
remain optional database fields for future map-picker, admin-verification, and
link-processing workflows; they are not required from users and no distance
ranking is implemented in Sprint 4.5.

Security and abuse protection:

- OTP requests are limited per normalized phone and IP in the running backend
  process.
- OTP verification is limited by persisted challenge attempt counts.
- Suggested-store submissions are limited per authenticated user.
- User sessions use the existing hashed refresh-token rotation and revocation
  infrastructure.
- User responses do not expose sessions, permissions, role internals, audit
  logs, password hashes, or refresh-token hashes.

Known Sprint 4.5 gaps:

- Production SMS provider delivery remains future work.
- Current rate-limit counters are process-local; Redis/distributed limits are
  required before horizontally scaled production deployment.
- Notification preference fields are not present in the approved user schema.
- Phone changes require a future OTP verification flow.
- Store suggestions are persisted for a future admin pipeline API; no admin UI
  or admin management endpoint is included in this sprint.

## Sprint 4.6 media uploads

Upload endpoint:

- `POST /media/uploads`
- Content type: `multipart/form-data`
- Fields: `file`, `purpose`
- Purposes: `store_logo`, `store_cover`, `offer_image`

Allowed files:

- JPEG
- PNG
- WebP
- Maximum size: 5 MB

SVG, GIF, executables, unknown MIME types, mismatched extensions, invalid
signatures, and oversized files are rejected.

Authenticated upload roles:

- `merchant_owner`
- `merchant_staff`
- `admin`
- `super_admin`

Normal users cannot upload merchant media. Uploads use generated UUID
filenames and are stored under `backend/uploads` in local development. Public
responses expose `/uploads/<generated-file>` and never expose local absolute
paths or storage keys.

Merchant linking endpoints:

- `PATCH /merchant/store/media`
  - optional `logoImageId`
  - optional `coverImageId`
- `PATCH /merchant/offers/:id/media`
  - required `imageId`

Only merchant owners can link media. Media purpose and uploader ownership are
validated. Offer media can be changed only while the offer is `draft` or
`rejected`; pending-review media changes are blocked.

Public store responses include:

- `logoImageId`
- `logoImageUrl`
- `coverImageId`
- `coverImageUrl`

Public offer responses include:

- `imageId`
- `imageUrl`

Local storage is implemented behind a storage interface. Production should
replace it with an S3-compatible adapter using environment-specific bucket,
region/endpoint, access-key, secret-key, and public-base-URL configuration.
Those credentials must remain server-only.

Known Sprint 4.6 gaps:

- No resizing, cropping, thumbnails, EXIF processing, moderation, or bulk
  uploads.
- No S3/CDN adapter is implemented yet.
- Width and height metadata are not extracted.
- Upload throttling is process-local and should move to Redis for scaled
  production.
- Admin upload is supported, but dedicated admin media-linking routes remain
  future work.

## Common auth errors

Auth failures use the standard error envelope:

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "يرجى تسجيل الدخول للمتابعة.",
    "details": [],
    "requestId": "req_..."
  }
}
```

Invalid credentials do not reveal whether an email or phone exists. Suspended
admin and merchant accounts are blocked.

## Local environment

`backend/.env.example` documents safe local placeholders:

- `DATABASE_URL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `PORT`
- `PRISMA_CONNECT_ON_START`

For local skeleton verification, `PRISMA_CONNECT_ON_START=false` lets the API
start even when PostgreSQL is unavailable. Database migrations and seed commands
still require a reachable PostgreSQL database.

## Future responsibilities

- Authentication and roles.
- Stores and branches.
- Deals and offer lifecycle.
- Favorites and follows.
- Store requests.
- Deal reports.
- Campaigns and banners.
- Categories and areas.
- Analytics events.
- Notifications foundation.

## Planned NestJS Modules

- `auth`
- `users`
- `merchant-auth`
- `admin-auth`
- `roles-permissions`
- `stores`
- `branches`
- `taxonomy`
- `deals`
- `deal-review`
- `store-requests`
- `reports`
- `campaigns`
- `placements`
- `favorites`
- `follows`
- `search`
- `uploads`
- `notifications`
- `analytics`
- `audit-log`

## Planned Security Implementation Notes

- Use auth guards for user, merchant, and admin sessions.
- Use role guards for admin roles.
- Use permission guards for admin permissions.
- Use ownership checks for merchant store/deal access and user-owned actions.
- Use validation pipes for all request DTOs.
- Use a global exception filter for standard API error responses.
- Add requestId middleware and include requestId in responses, server logs, and
  audit logs.
- Add an audit log service for sensitive admin mutations.
- Log technical details server-side only.
- Do not expose stack traces or internal service errors to clients.
- Add rate limiting later for OTP, login, store requests, reports, uploads, and
  expensive search/query endpoints.
- Sensitive admin actions must write to audit log.

## Planning References

- `docs/04_Data_API/SECURITY_REQUIREMENTS.md`
- `docs/04_Data_API/VALIDATION_RULES.md`
- `docs/04_Data_API/ERROR_HANDLING.md`
- `docs/04_Data_API/AUDIT_LOG_REQUIREMENTS.md`
- `docs/04_Data_API/ABUSE_PROTECTION.md`
- `docs/04_Data_API/API_REQUIREMENTS.md`
- `docs/04_Data_API/DATA_MODEL_DRAFT.md`

## Next sprint

Proceed to the next approved backend sprint after Sprint 4.5 acceptance.
