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
