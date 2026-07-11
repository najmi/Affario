# Affario Security Requirements

## A. Security Principles

- Backend must enforce all permissions.
- Frontend hiding is not security.
- Every sensitive action requires authentication and authorization.
- Users, merchants, and admins must only access data they are allowed to access.
- Errors must not expose technical details, stack traces, SQL details, storage keys, or internal service names.
- Sensitive admin actions must be audit logged.
- All ownership and permission checks must happen server-side before reading or mutating data.
- API responses should return only fields needed by the current client and role.

## B. Authentication Model

### User App

- User authentication uses phone OTP.
- Browsing public data is allowed without login.
- Login is required for:
  - Favorites.
  - Follow store.
  - Report deal if the report is tied to a user account.
  - Request store if the request is tied to a user account.
- OTP requests and verification attempts must be rate limited.

### Merchant Panel

- MVP authentication: email or phone plus password.
- A merchant user belongs to one or more stores.
- Merchant users can only manage stores and deals assigned to them.
- Merchant sessions must not allow access to admin APIs.

### Admin Panel

- MVP authentication: email plus password.
- Admin access is controlled by roles and permissions.
- 2FA is recommended later for high-risk roles such as مدير عام and مدير العمليات.
- Admin sessions must not allow merchant ownership bypass unless the admin has the required permission.

## C. Authorization / RBAC

### Roles

- Super Admin
- Operations Manager
- Content Reviewer
- Sales Agent
- Support Agent
- Marketing Manager
- Analyst / Viewer

### Permissions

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

### Permission Matrix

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

## D. Data Ownership Rules

### User

- Can view only published public data.
- Can manage only own favorites, follows, and user-tied reports.
- Can view only own submitted store requests if the request is tied to a logged-in user.
- Cannot access merchant, admin, draft, rejected, hidden, or unpublished data.

### Merchant

- Can view and update only own store profile where allowed.
- Can create and update only own deals.
- Cannot publish directly.
- Cannot approve, reject, or hide deals.
- Cannot access other stores, other merchant users, global analytics, admin notes, or audit logs.
- Can view analytics only for own stores/deals.

### Admin

- Access is based on role permissions.
- Admin access to sensitive actions must require both authentication and a permission check.
- Admin read access may be broader than merchant access, but mutation must still be permission-gated.

## E. Sensitive Actions Requiring Audit Log

- Approve deal.
- Reject deal.
- Request deal edit.
- Temporarily hide deal.
- Activate store.
- Suspend store.
- Convert store request to store draft.
- Change admin user role.
- Suspend admin user.
- Create or update campaign.
- Create or update placement.
- Update taxonomy.
- Resolve report.
- Reject report.

## F. Session and Token Policy

- Access tokens should have short expiry.
- Refresh tokens or session tokens should have longer but controlled expiry.
- Logout should invalidate the current session where possible.
- Suspended admin and merchant users must not continue using existing sessions.
- Token/session revocation will be implemented in the backend phase.
- Admin sessions should have stricter expiry than normal user sessions.
- Refresh/session rotation should be considered for admin and merchant accounts.
- Backend checks must verify the user status on sensitive requests, not only token validity.

## G. Password Policy

- Merchant and admin passwords must never be stored in plain text.
- Use bcrypt or argon2 for password hashing.
- MVP minimum password length should be at least 8 characters.
- Reset password flow is future work.
- Avoid revealing whether an email or phone exists during login/reset.
- Password hashes must never be returned by APIs or logs.
- Default/shared passwords are not allowed for production.

## H. Environment and Secrets

- No secrets in Git.
- Use environment variables for secrets and environment-specific settings.
- Separate dev, staging, and production secrets.
- Storage credentials and JWT secrets must be server-only.
- CORS must be restricted to approved domains in production.
- Production secrets must not be exposed to frontend bundles, logs, screenshots, seed files, or documentation examples.
- Rotate secrets if exposure is suspected.

## I. Field-Level Visibility

Fields that must not be exposed across clients:

- Admin internal notes are not visible to merchants or users.
- Sales notes are not visible to merchants or users.
- Audit logs are visible only to authorized admins.
- User personal data is limited by role and operational need.
- Merchant analytics is visible only to the owning merchant and authorized admin roles.
- Admin review notes intended for internal use must not be shown to merchants unless explicitly marked as merchant-facing.
- Rejection/request-edit notes can be shown to merchants only when intended as merchant feedback.
- Hidden campaign triggers must not be exposed to users as user-facing copy.

## J. Object-Level Authorization Examples

- Merchant cannot access another store's deals.
- Merchant cannot publish own deal directly.
- Sales Agent cannot approve deals.
- Content Reviewer cannot create admin users.
- Support Agent cannot manage campaigns.
- Marketing Manager cannot suspend stores.
- Analyst can view analytics but cannot mutate data.
- Admin permission checks must apply per action, not only per page.
- Ownership checks must apply per object ID in the request.

## Implementation Notes

- Use backend guards for authentication, role checks, permission checks, and ownership checks.
- Permission checks must be explicit in service or policy code.
- Never rely on route naming, frontend state, hidden buttons, or client-supplied role names as security.
- All admin mutations should include `admin_user_id`, role, action, entity type, entity id, reason when available, and timestamp in the audit log.
