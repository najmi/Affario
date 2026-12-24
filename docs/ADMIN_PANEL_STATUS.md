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

## Offer reports (December 2026)

- Customers report a problem from the offer sheet («الإبلاغ عن مشكلة»): offer ended, wrong price, wrong location, store not responding, unclear information, or other, with an optional note. No sign-in needed. `POST /public/offers/:id/reports`, limited to 3 reports per offer and 20 in total per network address every 15 minutes. Phone numbers and links in notes are replaced with placeholders.
- «البلاغات» in the admin panel lists open reports grouped by offer, the most reported first, with counts per reason and the latest notes. Actions: pause the offer (the merchant sees the reason) and close its reports, mark as resolved, or dismiss. Every action is in the activity log. `GET /admin/offer-reports?status=open|resolved|dismissed`, `PATCH /admin/offer-reports/offers/:offerId`.
- Live offers show «راجع فريق أفاريو هذا العرض قبل نشره» in the offer sheet, which is true because every public offer passes admin review.
