# Affario Validation Rules

All validation must be enforced on the backend. Frontend validation improves UX but is not trusted.

## Global Controlled Values

- Controlled values must come from database tables or backend enums, not arbitrary strings from clients.
- Controlled values include status, category, city, area, branch, role, permission, report type, campaign type, placement type, target type, rejection reason, and discount type.
- Frontend dropdowns are UX helpers only; backend validation remains required.

## Placeholder Text Length Limits

These are MVP placeholder limits and can be adjusted during final API freeze:

- Deal title: 120 characters.
- Store name: 120 characters.
- Description: 500 characters.
- Terms: 700 characters.
- Admin notes: 1000 characters.
- Report notes: 500 characters.
- Store request notes: 500 characters.
- Rejection/request-edit note to merchant: 700 characters.

## User

- `phone` is required for OTP login.
- Phone number must follow the supported Libya phone format for MVP.
- OTP must expire after a short configured period.
- OTP verification attempts must be limited per phone number, IP, and device/session where possible.
- A successful OTP verification should invalidate previous active OTP codes for that phone.

## Store

- `name` is required.
- `category_id` is required and must reference an active category.
- `city_id` and `area_id` are required and must reference active controlled values.
- `phone` and `whatsapp` must use valid local/international phone formats.
- Social links must be valid URLs when provided.
- `status` must be one of the allowed store statuses only.
- Merchant users cannot set admin-only statuses directly.

## Branch

- `store_id` is required.
- `city_id` and `area_id` are required and must reference active controlled values.
- `address` is optional but recommended.
- `phone` and `whatsapp` must be valid if provided.
- Branch status must be an allowed value only.

## Deal

- `title` is required.
- `store_id` is required.
- Branch or scope is required.
- `category_id` is required and must reference an active category.
- `start_date` is required.
- `end_date` is required.
- `end_date` must be after `start_date`.
- Discount percentage must be between 1 and 100.
- `price_after` must be less than `price_before` when both prices are provided.
- `terms` must have a length limit.
- Deal status must be an allowed value only.
- Merchant users cannot set status to published directly.
- Merchant-created deals should move to draft or pending review only.
- Admin review actions are required to publish, reject, request edit, or hide a deal.

### Deal Status Transitions

- Merchant deal flow: `draft` -> `pending_review` only.
- Merchant users cannot transition any deal to `published`.
- Admin review flow: `pending_review` -> `published`, `rejected`, or `needs_edit`.
- Published deals can transition to `paused` or `expired`.
- Hidden deals can be restored only by authorized admin action.
- Invalid state transitions should return `CONFLICT`.

## StoreRequest

- `suggested_store_name` is required.
- `category_id`, `city_id`, and `area_id` must use controlled values.
- `request_count` cannot be directly set by a user.
- Duplicate detection will be added later using normalized store name, area, phone/social links, and manual admin merge.
- User-submitted notes must have a length limit.

## DealReport

- `report_type` must be from the allowed report type list.
- `notes` must have a length limit.
- `user_id` is optional for MVP depending on login rules.
- Duplicate and spam protection will be added later.
- Report status must be an allowed value only.

## Campaign

- `internal_name` is required.
- `visible_title` is required.
- Hidden campaigns must have neutral user-facing `visible_title`.
- Start/end dates must be valid.
- `end_date` must be after `start_date`.
- Linked categories and target areas must use controlled values.
- Hidden timing trigger must not be shown as a user-facing title.
- Campaign status and type must be allowed values only.

## Placement

- Placement `type` must be a controlled value.
- Target type must be a controlled value.
- Start/end dates must be valid.
- `end_date` must be after `start_date`.
- Target entity must exist and be compatible with target type.

## Image Upload

- Allowed types: JPG, PNG, WEBP.
- Planned maximum size: 5MB.
- SVG is not allowed for MVP uploads.
- Filename must be sanitized.
- Image dimensions should be checked where practical.
- `image_url` must be created by backend after the upload flow.
- Merchant cannot submit arbitrary external `image_url` as a trusted image.
- Future flow: frontend requests a pre-signed upload URL, uploads to S3-compatible storage, then backend stores the final image metadata and URL.
