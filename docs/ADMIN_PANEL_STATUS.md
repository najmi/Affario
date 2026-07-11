# Admin Panel Status

## Current Status

WORKING locally for admin offer review workflow.

## Admin Login

- Super admin/admin local accounts work.
- Admin review endpoints require admin permissions.
- Merchant accounts receive denial on admin review endpoints.

## Review Queue

Accepted:

- pending merchant offers appear in admin review queue
- queue grouped/readable for review workflow
- selected offer details are shown

## Offer Detail

Accepted:

- admin can inspect submitted offer details
- relevant merchant/store/offer context is visible
- internal sensitive data is not intended for public User App exposure

## Approve / Reject

Accepted:

- admin can approve pending offers
- approved offers become active/public when publishing rules pass
- admin can reject with reason
- merchant can see rejection reason

## Rejection Templates / Mobile Flow

Accepted:

- rejection templates are readable
- textarea remains editable
- reject without reason blocked
- approve/reject actions remain visible after layout fixes
- mobile review flow accepted

## Known UX Notes

- FUTURE SPRINT: production hardening and deployment.
- FUTURE SPRINT: deeper audit/history review tools if required.
- FUTURE SPRINT: final responsive QA pass on target devices.
