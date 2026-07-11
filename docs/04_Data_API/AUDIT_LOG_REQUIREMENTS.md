# Affario Audit Log Requirements

## Purpose

Audit logs record sensitive admin and operational actions so Affario can trace who changed what, when, and why.

Audit logs are for internal accountability, support investigations, abuse monitoring, and operational debugging. They are not user-facing.

## Actions to Audit

- Approve deal.
- Reject deal.
- Request deal edit.
- Temporarily hide deal.
- Activate store.
- Suspend store.
- Convert store request to store draft.
- Merge duplicate store request.
- Change admin user role.
- Suspend admin user.
- Reactivate admin user.
- Create campaign.
- Update campaign.
- Activate hidden campaign.
- Create placement.
- Update placement.
- Update taxonomy.
- Resolve report.
- Reject report.

## Required Fields

- `id`
- `admin_user_id`
- `role`
- `action`
- `entity_type`
- `entity_id`
- `old_value`
- `new_value`
- `reason`
- `ip_address` optional
- `user_agent` optional
- `request_id`
- `created_at`

## Examples

### Admin Approved Deal

- `admin_user_id`: admin_123
- `role`: Content Reviewer
- `action`: approve_deal
- `entity_type`: deal
- `entity_id`: deal_456
- `old_value`: pending_review
- `new_value`: published
- `reason`: null

### Admin Rejected Deal With Reason

- `action`: reject_deal
- `entity_type`: deal
- `old_value`: pending_review
- `new_value`: rejected
- `reason`: الصورة غير واضحة

### Admin Suspended Store

- `action`: suspend_store
- `entity_type`: store
- `old_value`: active
- `new_value`: suspended
- `reason`: بلاغات متكررة لم يتم حلها

### Admin Changed Another Admin Role

- `action`: change_admin_role
- `entity_type`: admin_user
- `old_value`: Support Agent
- `new_value`: Operations Manager
- `reason`: تغيير مسؤوليات داخلية

### Admin Activated Hidden Campaign

- `action`: activate_campaign
- `entity_type`: campaign
- `old_value`: scheduled
- `new_value`: active
- `reason`: تفعيل حملة داخلية مخفية

## Rules

- Audit logs must be append-only.
- Audit logs should not be editable from admin UI.
- Audit logs cannot be edited from UI.
- Audit log retention policy will be defined later.
- Failed sensitive authorization attempts should be logged or security logged.
- Sensitive values should be summarized or redacted where needed.
- Use stable action names.
- Include `request_id` so logs can be correlated with API logs.
- `request_id` must correlate audit entries with API request logs.
