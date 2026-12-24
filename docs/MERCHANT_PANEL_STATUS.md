# Merchant Panel Status

## Current Status

WORKING on PC local development for accepted MVP merchant offer management flows.

Phone access: login from a phone at `http://<PC_IP>:3001` was blank because Next.js dev mode blocked its scripts for non-localhost addresses. Fixed by allowing private Wi-Fi addresses in `allowedDevOrigins` (dev server only); confirm once on a real phone.

## Login And Session

- Merchant owner login works.
- Merchant staff login works.
- Session survives refresh in local development.
- Logout clears session.

## Owner vs Staff

- Merchant owner can create/edit draft/rejected offers according to accepted rules.
- Merchant staff behavior is read-only/limited according to current accepted implementation.
- Staff cannot bypass owner-only offer mutation flows.

## Dashboard

Accepted:

- store summary
- branches list
- offers list
- rich offer cards
- collapsible dashboard groups
- status clarity cards/messages
- add-offer action separation

## Offer Create/Edit

Accepted:

- basic draft creation
- edit draft/rejected offer
- category restricted to store category
- backend validates category against store category
- subcategory persists
- branch/store scope behavior accepted after fixes

## Image Upload

Accepted:

- merchant uploads offer image
- JPG/PNG/WEBP
- max 3MB guardrail
- image can be selected before saving a new draft
- image can be attached to existing draft/rejected offers
- unsaved image warning exists

## Submit / Pending / Active / Rejected

Accepted:

- merchant submits offer for review
- pending offers lock merchant edits
- admin approval makes offers public when publishing rules pass
- admin rejection reason is visible to merchant
- rejected save/correct flow returns to draft where accepted

## Known UX Notes

- ACCEPTED WITH UX NOTE: post-submit return/sticky navigation can be improved later.
- ACCEPTED WITH UX NOTE: rejected save success next action can be refined later.
- Confirm Merchant Panel phone login on a real phone (fix is in place).
- FUTURE SPRINT: production deployment/domain configuration.

## Performance report (December 2026)

- `/analytics` (menu: «تقرير الأداء») shows, for the last 7, 30 or 90 days and compared with the previous period of the same length: offer impressions, offer opens, store opens, favourites saves, direction taps, WhatsApp taps, shares, new followers (and the total), and customers the merchant recorded.
- Per-offer table, best offer, busiest weekday and hours (Tripoli time, week starts Saturday), comparison with the average of other active stores in the same category (shown only with at least 3 other stores, names never shown), and searches on Affario that found nothing (shown only when made at least 3 times).
- A ready-made Arabic summary the merchant can copy or send on WhatsApp.
- «+ زبون من أفاريو» on the dashboard and report: the merchant taps it when a customer says they came from Affario (`POST /merchant/visits`, undo within 15 minutes with `POST /merchant/visits/undo`). It is the merchant's own count and is labelled that way.
- The report states clearly that these are interest numbers, not sales.
- API: `GET /merchant/report?days=7|30|90`. New public events: `POST /public/engagement/{offers|stores}/:id/contact-click` with `channel` `WHATSAPP`, `CALL` or `SHARE`.
- Changes on small numbers show the plain difference ("+2 عن الفترة السابقة") instead of a misleading percentage; percentages start once the previous period had at least 10.
- The category comparison is framed as next steps rather than "below average".
- «ملاحظات من العملاء على عروضك» appears on the dashboard when customers have reported a problem with the store's offers (`GET /merchant/offer-reports`), so the merchant can pause or fix the offer before the Affario team has to.
