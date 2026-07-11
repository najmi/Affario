# Affario MVP API Requirements

This document freezes the MVP REST-first API plan. It is documentation only; no backend routes are implemented yet.

Security references:

- `SECURITY_REQUIREMENTS.md`
- `VALIDATION_RULES.md`
- `ERROR_HANDLING.md`
- `AUDIT_LOG_REQUIREMENTS.md`
- `ABUSE_PROTECTION.md`

## Global API Rules

- REST first.
- Backend enforces auth, permission, ownership, validation, status transitions, and field visibility.
- Frontend hiding is not security.
- Errors follow `ERROR_HANDLING.md` with `requestId`.
- Protected list endpoints must support pagination before production.
- Sensitive admin mutations require permission checks and audit logs.
- Invalid state transitions return `CONFLICT`.

## Roles and Permissions

MVP roles:

- Super Admin
- Operations Manager
- Content Reviewer
- Sales Agent
- Support Agent
- Marketing Manager
- Analyst / Viewer

Permissions:

- `manage_admin_users`
- `review_deals`
- `manage_stores`
- `manage_store_requests`
- `manage_reports`
- `manage_campaigns`
- `manage_placements`
- `manage_taxonomy`
- `view_analytics`
- `view_audit_logs`

Permission matrix:

| Permission | Super Admin | Operations Manager | Content Reviewer | Sales Agent | Support Agent | Marketing Manager | Analyst / Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `manage_admin_users` | Yes | No | No | No | No | No | No |
| `review_deals` | Yes | Yes | Yes | No | No | No | Read only |
| `manage_stores` | Yes | Yes | No | Read limited | No | No | Read only |
| `manage_store_requests` | Yes | Yes | No | Yes | No | No | Read only |
| `manage_reports` | Yes | Yes | No | No | Yes | No | Read only |
| `manage_campaigns` | Yes | Yes | No | No | No | Yes | Read only |
| `manage_placements` | Yes | Yes | No | No | No | Yes | Read only |
| `manage_taxonomy` | Yes | Yes | No | No | No | No | Read only |
| `view_analytics` | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| `view_audit_logs` | Yes | Yes | No | No | No | No | Read only |

Read-only/read-limited behavior:

- Read-only/read-limited labels are for operational clarity.
- Backend implementation must enforce this through endpoint-level permissions and service policies.
- Mutation endpoints require explicit mutate permission.
- Read-only roles must never access mutation endpoints.

## Status Enums

- Deal: `draft`, `pending_review`, `published`, `rejected`, `needs_edit`, `expiring_soon`, `expired`, `paused`, `temporarily_hidden`.
- Store: `draft`, `pending_review`, `active`, `suspended`, `incomplete`.
- StoreRequest: `new`, `under_review`, `assigned`, `contacted`, `interested`, `converted_to_store_draft`, `added`, `duplicate`, `rejected`.
- DealReport: `new`, `under_review`, `resolved`, `rejected`, `temporarily_hidden`.
- Campaign: `draft`, `scheduled`, `active`, `expired`, `paused`.
- Placement: `draft`, `scheduled`, `active`, `expired`, `paused`.
- AdminUser: `active`, `suspended`.
- MerchantUser: `active`, `suspended`.
- Branch: `active`, `inactive`.
- Category/City/Area: `active`, `hidden`.

## Status Transition Rules

- Deal merchant flow: `draft` -> `pending_review`.
- Deal merchant rule: `pending_review` cannot be edited unless returned as `needs_edit`.
- Deal admin review: `pending_review` -> `published`, `rejected`, or `needs_edit`.
- Deal admin/system: `published` -> `paused`, `temporarily_hidden`, or `expired`.
- Store: `draft` -> `pending_review` -> `active`; `active` -> `suspended`; `incomplete` -> `pending_review` or `active`.
- StoreRequest: `new` -> `under_review` -> `assigned` -> `contacted` -> `interested` -> `converted_to_store_draft` -> `added`.
- StoreRequest: any active request can become `duplicate` or `rejected` by admin.
- DealReport: `new` -> `under_review` -> `resolved` or `rejected`; `under_review` -> `temporarily_hidden`.
- Campaign/Placement: `draft` -> `scheduled` -> `active` -> `expired`; `active` -> `paused`; `paused` -> `active` if date range is still valid.

## Endpoint Detail Format

Each endpoint below uses:

- Auth: none, user, merchant, or admin.
- Permission: required admin permission where applicable.
- Ownership: object-level rule.
- Validation: key validation notes.
- Audit: whether audit log is required.
- MVP notes: implementation notes for first backend pass.

## A. Auth APIs

| Method | Path | Purpose | Auth | Permission | Ownership | Validation | Audit | MVP notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| POST | `/auth/user/request-otp` | Request user OTP | None | None | Phone requester | Phone format; rate limit | Security log on abuse | No user enumeration |
| POST | `/auth/user/verify-otp` | Verify OTP and create session | None | None | Phone requester | OTP expiry/attempt limits | Security log on abuse | Invalidate used OTP |
| POST | `/auth/user/logout` | Logout user | User | None | Current session | Valid session | No | Invalidate current session where possible |
| POST | `/auth/merchant/login` | Merchant login | None | None | Merchant account | Email/phone + password; rate limit | Security log on abuse | Do not reveal account existence |
| POST | `/auth/merchant/logout` | Merchant logout | Merchant | None | Current session | Valid session | No | Invalidate current session where possible |
| GET | `/auth/merchant/me` | Merchant session profile | Merchant | None | Own account/stores | Active merchant status | No | Include assigned stores |
| POST | `/auth/admin/login` | Admin login | None | None | Admin account | Email + password; rate limit | Security log on abuse | 2FA later |
| POST | `/auth/admin/logout` | Admin logout | Admin | None | Current session | Valid session | No | Stricter admin expiry |
| GET | `/auth/admin/me` | Admin session profile | Admin | None | Own account | Active admin status | No | Include role/permissions |

## B. Public/User App APIs

### Public APIs

| Method | Path | Purpose | Auth | Permission | Ownership | Validation | Audit | MVP notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/public/home-feed` | Home feed | None | None | Public published data | City/area/lat/lng filters | No | Return banners, categories, deals, campaigns |
| GET | `/public/categories` | Active categories | None | None | Public | Status active/hidden | No | Active only |
| GET | `/public/cities` | Active cities | None | None | Public | Status active/hidden | No | Active only |
| GET | `/public/areas` | Active areas | None | None | Public | city_id optional | No | Active only |
| GET | `/public/areas/:id/fallbacks` | Nearby fallback areas | None | None | Public | Area exists/active | No | Used when area has few deals |
| GET | `/public/deals` | Deals list | None | None | Published deals only | Filters controlled | No | Hide draft/rejected/internal data |
| GET | `/public/deals/:id` | Deal details | None | None | Published deal only | Deal exists/published | No | Increment view event separately/later |
| GET | `/public/stores` | Stores list | None | None | Active stores only | Filters controlled | No | Hide suspended/incomplete stores |
| GET | `/public/stores/:id` | Store details | None | None | Active store only | Store exists/active | No | Include public branches/deals |
| GET | `/public/search` | Search deals/stores | None | None | Public data only | Query length; area/category controlled | No | Rate limit later |
| GET | `/public/campaign-sections` | Seasonal/hidden sections | None | None | Public visible titles only | Area/category/date filters | No | Never expose hidden trigger reason |
| GET | `/public/placements` | Banners/featured slots | None | None | Active placements only | Type/status/date range | No | Only active valid placements |

### Authenticated User APIs

| Method | Path | Purpose | Auth | Permission | Ownership | Validation | Audit | MVP notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/user/me` | User profile | User | None | Own user | Active session | No | Minimal profile |
| GET | `/user/favorites/deals` | Saved deals | User | None | Own favorites | Pagination | No | Published deals only in response |
| POST | `/user/favorites/deals/:dealId` | Save deal | User | None | Own favorite | Deal exists/published | No | Idempotent preferred |
| DELETE | `/user/favorites/deals/:dealId` | Unsave deal | User | None | Own favorite | Deal exists | No | Idempotent preferred |
| GET | `/user/followed-stores` | Followed stores | User | None | Own follows | Pagination | No | Active stores only |
| POST | `/user/followed-stores/:storeId` | Follow store | User | None | Own follow | Store exists/active | No | Idempotent preferred |
| DELETE | `/user/followed-stores/:storeId` | Unfollow store | User | None | Own follow | Store exists | No | Idempotent preferred |
| POST | `/user/store-requests` | Suggest/request store | User or anonymous if allowed | None | Own submission | Name required; controlled area/category | No | Spam protection; increments backend count |
| POST | `/user/deal-reports` | Report deal | User or anonymous if allowed | None | Own report if user-tied | Report type controlled; notes length | No | Stricter anonymous limits |
| GET | `/user/notifications` | User notifications | User | None | Own notifications | Pagination/status | No | Delivery later |

## C. Merchant APIs

All merchant endpoints require merchant auth, active merchant status, and store ownership where `storeId` or `dealId` is involved.

| Method | Path | Purpose | Auth | Permission | Ownership | Validation | Audit | MVP notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/merchant/dashboard` | Merchant dashboard | Merchant | None | Own stores only | Active merchant | No | Mock metrics become store-scoped metrics |
| GET | `/merchant/stores` | Assigned stores | Merchant | None | Own assigned stores | Assignment active | No | No other stores |
| GET | `/merchant/stores/:storeId` | Store profile | Merchant | None | Own store | Store assignment | No | Hide admin internal notes |
| PATCH | `/merchant/stores/:storeId` | Update allowed store fields | Merchant | None | Own store | Store validation; controlled category/area | Maybe admin workflow later | Some changes may require admin approval later |
| GET | `/merchant/stores/:storeId/branches` | Store branches | Merchant | None | Own store | Store assignment | No | Active/inactive based on merchant scope |
| POST | `/merchant/deals` | Create deal draft | Merchant | None | Own store | Deal validation | No | Status starts `draft` |
| GET | `/merchant/deals` | List own deals | Merchant | None | Own stores | Filters controlled | No | No global data |
| GET | `/merchant/deals/:dealId` | Deal details | Merchant | None | Own deal | Deal belongs to own store | No | Include merchant-visible review notes |
| PATCH | `/merchant/deals/:dealId` | Edit deal | Merchant | None | Own deal | Deal validation; status rules | No | Cannot edit pending unless `needs_edit` |
| POST | `/merchant/deals/:dealId/submit-for-review` | Submit deal | Merchant | None | Own deal | `draft` or `needs_edit` -> `pending_review` | No | Merchant cannot publish |
| POST | `/merchant/deals/:dealId/pause` | Pause own published deal | Merchant | None | Own deal | Allowed status transition | No | Admin may still hide/suspend |
| POST | `/merchant/deals/:dealId/save-draft` | Save draft | Merchant | None | Own deal | Draft validation minimum | No | No public visibility |
| GET | `/merchant/analytics` | Merchant analytics | Merchant | None | Own stores/deals | Date filters; store filters scoped | No | Aggregate own data only |
| POST | `/merchant/uploads/presign` | Presign image upload | Merchant | None | Own target store/deal | JPG/PNG/WEBP; max 5MB planned | No | Backend records metadata; no arbitrary URL trust |

## D. Admin APIs

### Admin Users and Roles

| Method | Path | Purpose | Auth | Permission | Ownership | Validation | Audit | MVP notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/admin/users` | List admin users | Admin | `manage_admin_users` | Global | Filters controlled | No | Viewer later may be read-only |
| POST | `/admin/users` | Create admin user | Admin | `manage_admin_users` | Global | Email, role, status | Yes | No default shared passwords |
| PATCH | `/admin/users/:id` | Update admin user | Admin | `manage_admin_users` | Global | Role/status controlled | Yes | Role changes audited |
| POST | `/admin/users/:id/suspend` | Suspend admin user | Admin | `manage_admin_users` | Global | Active -> suspended | Yes | Revoke sessions |
| POST | `/admin/users/:id/reactivate` | Reactivate admin | Admin | `manage_admin_users` | Global | suspended -> active | Yes | Audit required |
| GET | `/admin/roles` | List roles | Admin | `manage_admin_users` or read role | Global | None | No | Stable seeded roles |
| GET | `/admin/permissions` | List permissions | Admin | `manage_admin_users` or read role | Global | None | No | Stable seeded permissions |

### Stores

| Method | Path | Purpose | Auth | Permission | Ownership | Validation | Audit | MVP notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/admin/stores` | List stores | Admin | `manage_stores` | Global | Filters controlled | No | Include statuses |
| GET | `/admin/stores/:id` | Store detail | Admin | `manage_stores` | Global | Store exists | No | May include internal/admin fields |
| PATCH | `/admin/stores/:id` | Update store | Admin | `manage_stores` | Global | Store validation | Yes if sensitive | Audit important fields |
| POST | `/admin/stores/:id/activate` | Activate store | Admin | `manage_stores` | Global | Valid transition | Yes | Store becomes public if complete |
| POST | `/admin/stores/:id/suspend` | Suspend store | Admin | `manage_stores` | Global | Valid transition; reason | Yes | Existing public data hidden/limited |

### Deal Reviews

| Method | Path | Purpose | Auth | Permission | Ownership | Validation | Audit | MVP notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/admin/deal-reviews` | Review queue | Admin | `review_deals` | Global | Status filters controlled | No | Compact ops queue |
| GET | `/admin/deal-reviews/:dealId` | Review detail | Admin | `review_deals` | Global | Deal exists | No | Include internal review fields |
| POST | `/admin/deal-reviews/:dealId/approve` | Approve/publish | Admin | `review_deals` | Global | `pending_review` -> `published` | Yes | Audit with admin user |
| POST | `/admin/deal-reviews/:dealId/reject` | Reject deal | Admin | `review_deals` | Global | Reason controlled; note optional | Yes | Merchant-facing note optional |
| POST | `/admin/deal-reviews/:dealId/request-edit` | Request edit | Admin | `review_deals` | Global | Reason controlled; note optional | Yes | Status `needs_edit` |
| POST | `/admin/deal-reviews/:dealId/hide-temporarily` | Hide deal | Admin | `review_deals` | Global | Reason required | Yes | Status `temporarily_hidden` |

### Store Requests

Duplicate behavior:

- Users cannot directly set `request_count`.
- If `normalized_store_name` plus `area_id` matches an active request, backend should create a StoreRequestSubmission and increment or derive `request_count`.
- Admin can manually merge suspected duplicates.
- Duplicate handling may return `CONFLICT` or an idempotent merged response depending on final API design.

| Method | Path | Purpose | Auth | Permission | Ownership | Validation | Audit | MVP notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/admin/store-requests` | Pipeline list | Admin | `manage_store_requests` | Global | Filters controlled | No | Sales pipeline |
| GET | `/admin/store-requests/:id` | Request detail | Admin | `manage_store_requests` | Global | Request exists | No | Include internal notes |
| PATCH | `/admin/store-requests/:id` | Update status/priority | Admin | `manage_store_requests` | Global | Status/priority controlled | Yes if sensitive | Sales workflow |
| POST | `/admin/store-requests/:id/assign` | Assign sales user | Admin | `manage_store_requests` | Global | Admin user exists | Yes | Assignment audited |
| POST | `/admin/store-requests/:id/add-note` | Add sales note | Admin | `manage_store_requests` | Global | Note length | No | Internal only |
| POST | `/admin/store-requests/:id/convert-to-store-draft` | Convert request | Admin | `manage_store_requests` | Global | Valid transition | Yes | Creates draft store later |
| POST | `/admin/store-requests/:id/merge-duplicate` | Merge duplicate | Admin | `manage_store_requests` | Global | Target exists | Yes | Update counts |
| POST | `/admin/store-requests/:id/reject` | Reject request | Admin | `manage_store_requests` | Global | Reason optional/controlled | Yes | Status `rejected` |

### Reports

| Method | Path | Purpose | Auth | Permission | Ownership | Validation | Audit | MVP notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/admin/reports` | Reports queue | Admin | `manage_reports` | Global | Filters controlled | No | Support workflow |
| GET | `/admin/reports/:id` | Report detail | Admin | `manage_reports` | Global | Report exists | No | Hide reporter identity from merchant |
| PATCH | `/admin/reports/:id` | Update report | Admin | `manage_reports` | Global | Status controlled | Yes if status changes | Internal notes separate |
| POST | `/admin/reports/:id/resolve` | Resolve report | Admin | `manage_reports` | Global | Valid transition | Yes | Status `resolved` |
| POST | `/admin/reports/:id/reject` | Reject report | Admin | `manage_reports` | Global | Valid transition/reason | Yes | Status `rejected` |
| POST | `/admin/reports/:id/hide-deal-temporarily` | Hide linked deal | Admin | `manage_reports` | Global | Reason required | Yes | Also affects deal status |
| POST | `/admin/reports/:id/contact-merchant` | Mark merchant contact | Admin | `manage_reports` | Global | Note optional | No | Operational tracking |

### Taxonomy

| Method | Path | Purpose | Auth | Permission | Ownership | Validation | Audit | MVP notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/admin/categories` | List categories | Admin | `manage_taxonomy` | Global | Filters controlled | No | Include hidden |
| POST | `/admin/categories` | Create category | Admin | `manage_taxonomy` | Global | Name/status/sort | Yes | Affects public filters |
| PATCH | `/admin/categories/:id` | Update category | Admin | `manage_taxonomy` | Global | Status/sort/name | Yes | Audit required |
| GET | `/admin/cities` | List cities | Admin | `manage_taxonomy` | Global | Filters controlled | No | Include hidden |
| POST | `/admin/cities` | Create city | Admin | `manage_taxonomy` | Global | Name/status/sort | Yes | Audit required |
| PATCH | `/admin/cities/:id` | Update city | Admin | `manage_taxonomy` | Global | Status/sort/name | Yes | Audit required |
| GET | `/admin/areas` | List areas | Admin | `manage_taxonomy` | Global | City/status filters | No | Include hidden |
| POST | `/admin/areas` | Create area | Admin | `manage_taxonomy` | Global | City exists/name/status | Yes | Audit required |
| PATCH | `/admin/areas/:id` | Update area | Admin | `manage_taxonomy` | Global | Status/sort/name | Yes | Audit required |
| GET | `/admin/area-fallbacks` | List fallback config | Admin | `manage_taxonomy` | Global | Area filters | No | Nearby area config |
| PUT | `/admin/area-fallbacks` | Replace fallback config | Admin | `manage_taxonomy` | Global | Areas controlled | Yes | Audit required |

### Campaigns

| Method | Path | Purpose | Auth | Permission | Ownership | Validation | Audit | MVP notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/admin/campaigns` | List campaigns | Admin | `manage_campaigns` | Global | Filters controlled | No | Include hidden internal campaigns |
| POST | `/admin/campaigns` | Create campaign | Admin | `manage_campaigns` | Global | Date range/type/status/title | Yes | Hidden trigger not user-facing |
| PATCH | `/admin/campaigns/:id` | Update campaign | Admin | `manage_campaigns` | Global | Controlled fields | Yes | Audit required |
| POST | `/admin/campaigns/:id/activate` | Activate campaign | Admin | `manage_campaigns` | Global | Valid date/status transition | Yes | Audit required |
| POST | `/admin/campaigns/:id/pause` | Pause campaign | Admin | `manage_campaigns` | Global | Active -> paused | Yes | Audit required |

### Placements

| Method | Path | Purpose | Auth | Permission | Ownership | Validation | Audit | MVP notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/admin/placements` | List placements | Admin | `manage_placements` | Global | Filters controlled | No | Operational list |
| POST | `/admin/placements` | Create placement | Admin | `manage_placements` | Global | Type/target/date/status | Yes | Audit required |
| PATCH | `/admin/placements/:id` | Update placement | Admin | `manage_placements` | Global | Controlled fields | Yes | Audit required |
| POST | `/admin/placements/:id/activate` | Activate placement | Admin | `manage_placements` | Global | Valid transition/date | Yes | Audit required |
| POST | `/admin/placements/:id/pause` | Pause placement | Admin | `manage_placements` | Global | Active -> paused | Yes | Audit required |

### Audit and Analytics

| Method | Path | Purpose | Auth | Permission | Ownership | Validation | Audit | MVP notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/admin/audit-logs` | View audit logs | Admin | `view_audit_logs` | Global | Filters/pagination | No | Append-only records |
| GET | `/admin/analytics` | Admin analytics | Admin | `view_analytics` | Global | Date/filter controls | No | No PII leakage beyond role |

## Image Upload Flow

1. Merchant/Admin selects image.
2. Frontend validates basic type/size for UX.
3. Backend validates request and ownership/permission.
4. Backend creates pre-signed upload URL.
5. Frontend uploads directly to S3-compatible storage.
6. Backend receives/records image metadata.
7. Image status starts as `uploaded` or `pending_review` where relevant.
8. Admin reviews image as part of deal or store profile review.
9. Backend exposes safe image URL to clients.

Restrictions:

- JPG, PNG, WEBP only.
- Max planned size: 5MB.
- No SVG in MVP.
- Do not trust arbitrary external `image_url` from merchant.
- Store filename and metadata safely.
- Future malware scanning enhancement.

## Analytics Events

User App:

- `app_open`
- `home_view`
- `deal_view`
- `deal_save`
- `deal_share`
- `deal_whatsapp_click`
- `deal_call_click`
- `deal_location_click`
- `store_view`
- `store_follow`
- `store_share`
- `search_submitted`
- `category_opened`
- `store_request_submitted`
- `deal_report_submitted`

Merchant Panel:

- `merchant_login`
- `merchant_deal_created`
- `merchant_deal_submitted`
- `merchant_deal_saved_draft`
- `merchant_profile_updated`

Admin Panel:

- `admin_login`
- `deal_approved`
- `deal_rejected`
- `deal_edit_requested`
- `store_suspended`
- `campaign_activated`
- `placement_created`

Analytics event fields:

- `user_id` optional
- `merchant_user_id` optional
- `admin_user_id` optional
- `store_id` optional
- `deal_id` optional
- `campaign_id` optional
- `placement_id` optional
- `event_type`
- `metadata` jsonb
- `created_at`

## Field Visibility Summary

- Public APIs expose only published/active public data.
- Merchant APIs expose only owning merchant store/deal data and merchant-facing review notes.
- Admin APIs expose internal fields only when role/permission allows.
- Audit logs are visible only to authorized admins.
- Sales notes, internal admin notes, and hidden campaign trigger reasons are never exposed to public or merchant clients.
