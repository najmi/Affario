# Affario MVP Data Model Draft

This is the frozen MVP data model draft for backend/database implementation planning. It is not a migration.

Security alignment:

- Backend enforces permissions, ownership, validation, status transitions, and field visibility.
- Internal notes, sales notes, audit logs, and hidden campaign triggers are not public.
- Merchant data access is scoped by store ownership.
- Sensitive admin mutations require permissions and audit logs.

## Entity Map

```mermaid
erDiagram
    USER ||--o{ FAVORITE_DEAL : saves
    USER ||--o{ FOLLOWED_STORE : follows
    USER ||--o{ STORE_REQUEST_SUBMISSION : submits
    USER ||--o{ DEAL_REPORT : reports
    ROLE ||--o{ ADMIN_USER : assigned
    ROLE ||--o{ ROLE_PERMISSION : grants
    PERMISSION ||--o{ ROLE_PERMISSION : included
    ADMIN_USER ||--o{ AUDIT_LOG : performs
    MERCHANT_USER ||--o{ MERCHANT_USER_STORE : manages
    STORE ||--o{ MERCHANT_USER_STORE : assigned
    CITY ||--o{ AREA : contains
    AREA ||--o{ AREA_FALLBACK : source
    CATEGORY ||--o{ STORE : classifies
    CATEGORY ||--o{ DEAL : classifies
    STORE ||--o{ BRANCH : has
    STORE ||--o{ DEAL : owns
    DEAL ||--o{ DEAL_IMAGE : has
    DEAL ||--o{ DEAL_REVIEW_NOTE : receives
    DEAL ||--o{ DEAL_REPORT : receives
    STORE_REQUEST ||--o{ STORE_REQUEST_NOTE : receives
    STORE_REQUEST ||--o{ STORE_REQUEST_SUBMISSION : counts
    CAMPAIGN ||--o{ CAMPAIGN_DEAL : includes
    DEAL ||--o{ CAMPAIGN_DEAL : linked
    PLACEMENT }o--|| CAMPAIGN : may_target
    ANALYTICS_EVENT }o--|| DEAL : may_reference
```

## Identity and Access

### User

Purpose: End user for the mobile app.

Key fields:

- `id`
- `phone`
- `phone_verified_at`
- `name`
- `city_id`
- `area_id`
- `location_permission_status`
- `status`
- `created_at`
- `updated_at`

Relationships:

- Owns favorite deals, followed stores, deal reports, notifications, and user-tied store request submissions.

Statuses:

- `active`
- `suspended` later if needed

Ownership/security:

- Users can manage only their own favorites, follows, reports, notifications, and store request submissions.
- Users can view only published public data.

MVP notes:

- Browsing is public; login is required only for user-tied actions.

### AdminUser

Purpose: Internal Affario staff account.

Key fields:

- `id`
- `email`
- `password_hash`
- `name`
- `role_id`
- `status`
- `last_login_at`
- `created_at`
- `updated_at`

Relationships:

- Belongs to one role.
- Performs auditable actions.

Statuses:

- `active`
- `suspended`

Ownership/security:

- Access is permission-based.
- Password hash is never exposed.
- Suspended admins must not continue using existing sessions.

### MerchantUser

Purpose: Merchant account for managing assigned stores and deals.

Key fields:

- `id`
- `email`
- `phone`
- `password_hash`
- `name`
- `status`
- `last_login_at`
- `created_at`
- `updated_at`

Relationships:

- Assigned to one or more stores through `MerchantUserStore`.

Statuses:

- `active`
- `suspended`

Ownership/security:

- Can access only assigned stores and their deals/analytics.
- Cannot publish deals directly.
- Password hash is never exposed.

### Role

Purpose: Admin RBAC role.

MVP roles:

- Super Admin
- Operations Manager
- Content Reviewer
- Sales Agent
- Support Agent
- Marketing Manager
- Analyst / Viewer

Key fields:

- `id`
- `name`
- `display_name`
- `status`
- `created_at`
- `updated_at`

### Permission

Purpose: Stable backend permission key.

MVP permissions:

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

Key fields:

- `id`
- `key`
- `description`
- `created_at`

### RolePermission

Purpose: Join table between roles and permissions.

Key fields:

- `id`
- `role_id`
- `permission_id`
- `created_at`

### MerchantUserStore

Purpose: Assign merchant users to stores.

Key fields:

- `id`
- `merchant_user_id`
- `store_id`
- `role`
- `status`
- `created_at`
- `updated_at`

Security notes:

- Merchant ownership checks use this table.
- Suspended assignments must block merchant store/deal access.

## Permission Matrix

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

Read-only/read-limited notes:

- The matrix uses read-only/read-limited labels for operational clarity.
- Backend implementation must enforce this through endpoint-level permissions and service policies.
- Mutation endpoints require explicit mutate permission.
- Read-only roles must never access mutation endpoints.

## Location and Taxonomy

### Category

Purpose: Controlled category list for stores, deals, filters, campaigns, and placements.

Key fields: `id`, `name_ar`, `icon`, `sort_order`, `status`, `created_at`, `updated_at`.

Statuses: `active`, `hidden`.

Security notes: Public clients see only active categories.

### City

Purpose: Controlled city list.

Key fields: `id`, `name_ar`, `sort_order`, `status`, `created_at`, `updated_at`.

Statuses: `active`, `hidden`.

### Area

Purpose: Controlled area list for user area selection, stores, deals, and fallback logic.

Key fields: `id`, `city_id`, `name_ar`, `sort_order`, `status`, `created_at`, `updated_at`.

Statuses: `active`, `hidden`.

### AreaFallback

Purpose: Nearby-area configuration used when a user's area has too few offers.

Key fields: `id`, `area_id`, `fallback_area_id`, `sort_order`, `created_at`, `updated_at`.

Security notes: Admin-only mutation through taxonomy permission.

## Stores

### MediaAsset

Purpose: Generic uploaded media metadata for deal images, store logos, store covers, placements, and future banners.

Key fields:

- `id`
- `uploaded_by_user_id` optional
- `uploaded_by_merchant_user_id` optional
- `uploaded_by_admin_user_id` optional
- `owner_type`
- `owner_id`
- `usage_type`: `deal_image`, `store_logo`, `store_cover`, `placement_image`, `banner_image`
- `original_filename`
- `sanitized_filename`
- `mime_type`
- `file_size_bytes`
- `width`
- `height`
- `storage_provider`
- `storage_key`
- `public_url` or `image_url`
- `status`: `uploaded`, `pending_review`, `approved`, `rejected`
- `created_at`
- `updated_at`

Relationships:

- `stores.logo_image_id` references `MediaAsset`.
- `stores.cover_image_id` references `MediaAsset`.
- `placements.image_id` references `MediaAsset`.
- `deal_images` can reference `MediaAsset` while keeping deal-specific review/order fields.

Security notes:

- Backend creates and owns media URLs.
- No arbitrary external `image_url` from merchants is trusted.
- JPG, PNG, and WEBP only for MVP.
- SVG is not allowed for MVP.

### Store

Purpose: Merchant/store profile shown publicly after approval.

Key fields:

- `id`
- `name_ar`
- `normalized_name`
- `logo_image_id`
- `cover_image_id`
- `category_id`
- `description`
- `city_id`
- `area_id`
- `address`
- `latitude`
- `longitude`
- `phone`
- `whatsapp`
- `instagram_url`
- `facebook_url`
- `opening_hours`
- `status`
- `is_featured`
- `created_by_admin_user_id`
- `updated_by_admin_user_id`
- `created_at`
- `updated_at`

Relationships:

- Has branches and deals.
- Assigned to merchant users.

Statuses:

- `draft`
- `pending_review`
- `active`
- `suspended`
- `incomplete`

Visibility:

- Public clients see active public fields only.
- Internal/admin notes are not stored here; use admin notes/workflow tables where needed.

Ownership/security:

- Merchants can update only assigned stores where allowed.
- Admins can activate/suspend with `manage_stores`.

### Branch

Purpose: Store branch and location data.

Key fields: `id`, `store_id`, `name`, `city_id`, `area_id`, `address`, `latitude`, `longitude`, `phone`, `whatsapp`, `opening_hours`, `status`, `created_at`, `updated_at`.

Statuses: `active`, `inactive`.

Ownership/security:

- Merchants can manage branches only for assigned stores.

### StoreSocialLink

Purpose: Optional future normalization for multiple social channels.

MVP note:

- Store table can keep `instagram_url` and `facebook_url` directly for MVP.
- Add this table later only if more channels or multiple links per store are needed.

### StoreRequest

Purpose: User-suggested store demand pipeline for sales/admin.

Key fields:

- `id`
- `suggested_store_name`
- `normalized_store_name`
- `category_id`
- `city_id`
- `area_id`
- `address`
- `phone`
- `whatsapp`
- `instagram_url`
- `facebook_url`
- `request_count`
- `status`
- `priority`
- `assigned_to_sales_user_id`
- `converted_store_id`
- `converted_by_admin_user_id`
- `created_at`
- `updated_at`

Statuses:

- `new`
- `under_review`
- `assigned`
- `contacted`
- `interested`
- `converted_to_store_draft`
- `added`
- `duplicate`
- `rejected`

Visibility:

- Sales notes and admin notes are internal only.
- Users may see only their own submitted request summary if supported.

### StoreRequestSubmission

Purpose: Individual user submission/vote for a store request.

Key fields: `id`, `store_request_id`, `user_id`, `source`, `notes`, `created_at`.

Security notes:

- Users cannot directly set `request_count`.
- Backend increments/aggregates demand.
- If `normalized_store_name` plus `area_id` matches an active request, backend should create a `StoreRequestSubmission` and increment or derive `request_count`.
- Admins can manually merge suspected duplicates.
- Duplicate handling may return `CONFLICT` or an idempotent merged response depending on final API design.

### StoreRequestNote

Purpose: Internal sales/admin follow-up notes.

Key fields: `id`, `store_request_id`, `admin_user_id`, `note`, `note_type`, `created_at`, `updated_at`.

Visibility:

- Internal only; never exposed to users or merchants.

## Deals

### Deal

Purpose: Offer created by merchant and reviewed by admin before public visibility.

Key fields:

- `id`
- `store_id`
- `branch_id`
- `scope`
- `created_by_merchant_user_id`
- `reviewed_by_admin_user_id`
- `title`
- `description`
- `category_id`
- `area_id`
- `template_key`
- `discount_type`
- `discount_value`
- `price_before`
- `price_after`
- `start_date`
- `end_date`
- `terms`
- `availability_note`
- `status`
- `rejection_reason`
- `merchant_visible_review_note`
- `internal_review_note`
- `is_featured`
- `is_seasonal`
- `views_count`
- `whatsapp_clicks`
- `call_clicks`
- `direction_clicks`
- `share_count`
- `save_count`
- `created_at`
- `updated_at`

Statuses:

- `draft`
- `pending_review`
- `published`
- `rejected`
- `needs_edit`
- `expiring_soon`
- `expired`
- `paused`
- `temporarily_hidden`

Visibility:

- Public clients see only published/eligible public fields.
- Merchant-facing review notes can be shown to owning merchant.
- Internal review notes are admin-only.

Ownership/security:

- Merchant can create/edit only own store deals.
- Merchant cannot publish directly.
- Admin review actions require `review_deals` and audit log.

### DealImage

Purpose: Image metadata for deal images.

Key fields: `id`, `deal_id`, `media_asset_id`, `uploaded_by_merchant_user_id`, `uploaded_by_admin_user_id`, `original_filename`, `sanitized_filename`, `mime_type`, `file_size_bytes`, `width`, `height`, `storage_provider`, `storage_key`, `image_url`, `status`, `created_at`, `updated_at`.

Statuses: `uploaded`, `pending_review`, `approved`, `rejected`.

Security notes:

- Do not trust arbitrary external image URLs from merchants.
- Backend owns the safe image URL and metadata.
- For MVP, `deal_images` may keep duplicated image metadata for simple deal-specific querying, but it should reference `media_assets(id)` when the generic media table is introduced.

### DealTemplate

Purpose: Controlled template list for merchant offer wizard.

Key fields: `id`, `key`, `name_ar`, `example_ar`, `status`, `sort_order`, `created_at`, `updated_at`.

MVP notes:

- Can be seeded/static initially.

### DealReviewNote

Purpose: Admin review notes and merchant-facing feedback.

Key fields: `id`, `deal_id`, `admin_user_id`, `note`, `reason`, `is_visible_to_merchant`, `created_at`.

Visibility:

- Merchant sees only notes marked visible.
- Internal notes remain admin-only.

### FavoriteDeal

Purpose: User saved deals.

Key fields: `id`, `user_id`, `deal_id`, `created_at`.

Ownership/security:

- User can manage only own favorites.

### FollowedStore

Purpose: User followed stores.

Key fields: `id`, `user_id`, `store_id`, `created_at`.

Ownership/security:

- User can manage only own follows.

### DealReport

Purpose: User report about a deal.

Key fields: `id`, `deal_id`, `user_id`, `report_type`, `notes`, `status`, `resolved_by_admin_user_id`, `created_at`, `updated_at`.

Statuses:

- `new`
- `under_review`
- `resolved`
- `rejected`
- `temporarily_hidden`

Visibility:

- User notes are visible to authorized support/admin.
- Merchant should not see reporter identity.

### DealReportNote

Purpose: Internal support/admin handling notes for reports.

Key fields: `id`, `deal_report_id`, `admin_user_id`, `note`, `created_at`.

Visibility:

- Internal only.

## Campaigns and Placements

### Campaign

Purpose: Seasonal, hidden internal, weekend, or sponsored campaign grouping.

Key fields: `id`, `internal_name`, `visible_title`, `campaign_type`, `hidden_trigger_reason`, `start_date`, `end_date`, `status`, `is_hidden_trigger`, `created_by_admin_user_id`, `updated_by_admin_user_id`, `created_at`, `updated_at`.

Statuses:

- `draft`
- `scheduled`
- `active`
- `expired`
- `paused`

Visibility:

- Hidden trigger reason is internal only.
- Users see only neutral `visible_title`.
- Avoid relying only on UUID arrays for campaign targets in final schema.
- Use `CampaignTargetCategory` and `CampaignTargetArea` join tables for queryable MVP implementation.

### CampaignTargetCategory

Purpose: Queryable campaign-to-category target join table.

Key fields: `id`, `campaign_id`, `category_id`, `created_at`.

### CampaignTargetArea

Purpose: Queryable campaign-to-area target join table.

Key fields: `id`, `campaign_id`, `area_id`, `created_at`.

### CampaignDeal

Purpose: Link deals to campaigns.

Key fields: `id`, `campaign_id`, `deal_id`, `sort_order`, `created_at`.

### Placement

Purpose: Banners and featured placements.

Key fields: `id`, `title`, `placement_type`, `target_type`, `target_id`, `image_id`, `image_url`, `start_date`, `end_date`, `status`, `created_by_admin_user_id`, `updated_by_admin_user_id`, `created_at`, `updated_at`.

Statuses:

- `draft`
- `scheduled`
- `active`
- `expired`
- `paused`

Security notes:

- Mutations require `manage_placements` and audit log.

## Notifications and Analytics

### Notification

Purpose: Future user notifications and reminders.

Key fields: `id`, `user_id`, `type`, `title`, `body`, `entity_type`, `entity_id`, `scheduled_at`, `sent_at`, `read_at`, `status`, `created_at`, `updated_at`.

MVP notes:

- Notification delivery is later; model reserved for reminders and campaign notifications.

### AnalyticsEvent

Purpose: Event stream for app, merchant panel, and admin operations analytics.

MVP event types:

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

Key fields:

- `id`
- `event_type`
- `user_id` optional
- `merchant_user_id` optional
- `admin_user_id` optional
- `store_id` optional
- `deal_id` optional
- `campaign_id` optional
- `placement_id` optional
- `metadata` jsonb
- `created_at`

## Audit

### AuditLog

Purpose: Append-only record of sensitive admin actions.

Key fields: `id`, `admin_user_id`, `role`, `action`, `entity_type`, `entity_id`, `old_value`, `new_value`, `reason`, `ip_address`, `user_agent`, `request_id`, `created_at`.

Security notes:

- Audit logs are admin-only.
- Audit logs cannot be edited from UI.
- Sensitive admin mutations must write audit logs.

## Status Transition Rules

### Deal

- Merchant: `draft` -> `pending_review`.
- Merchant: `pending_review` cannot be edited unless returned as `needs_edit`.
- Admin: `pending_review` -> `published`, `rejected`, or `needs_edit`.
- Admin: `published` -> `paused`, `temporarily_hidden`, or `expired`.
- System later: `published` -> `expired` based on `end_date`.
- Invalid transitions return `CONFLICT`.

### Store

- `draft` -> `pending_review` -> `active`.
- `active` -> `suspended`.
- `incomplete` -> `pending_review` or `active` after completion.

### StoreRequest

- `new` -> `under_review` -> `assigned` -> `contacted` -> `interested` -> `converted_to_store_draft` -> `added`.
- Any active request can become `duplicate` or `rejected` by admin.

### DealReport

- `new` -> `under_review` -> `resolved` or `rejected`.
- `under_review` -> `temporarily_hidden` if admin hides the deal.

### Campaign and Placement

- `draft` -> `scheduled` -> `active` -> `expired`.
- `active` -> `paused`.
- `paused` -> `active` if still within valid date range.

## Image Upload Flow

1. Merchant/Admin selects image.
2. Frontend validates basic type/size for UX.
3. Backend validates request and ownership/permission.
4. Backend creates pre-signed upload URL.
5. Frontend uploads directly to S3-compatible storage.
6. Backend receives or records image metadata.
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
