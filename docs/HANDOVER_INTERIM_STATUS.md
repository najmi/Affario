# Affario Interim Handover Status

Last updated: Sprint 6.6A

Affario is a Libya-focused Arabic RTL discounts and deals discovery product. It is not an e-commerce checkout app.

This is an interim handover note after the accepted Merchant/Admin/User App integration milestones. It is not a production release certificate.

## Components

| Component | Path | Current status |
| --- | --- | --- |
| Backend | `backend` | WORKING locally for auth, merchant offers, admin review, public APIs, media serving |
| Database | `database`, `backend/prisma` | WORKING locally with PostgreSQL/Prisma migrations and seed data |
| User App | `apps/user_app` | WORKING for public browsing, public offer images, offer details, share sheet, Merchant Panel link |
| Merchant Panel | `apps/merchant_panel` | WORKING on PC for login, dashboard, draft/edit/submit, image upload, status clarity |
| Admin Panel | `apps/admin_panel` | WORKING for admin offer review queue, approve/reject, rejection reason flow |

## Accepted Sprint Summary

| Sprint | Status | Summary |
| --- | --- | --- |
| 6.1A Merchant Panel Login + Read-Only Dashboard | ACCEPTED | Merchant owner/staff login, session, dashboard, store/branch/offer read-only view |
| 6.1B Basic Create/Edit Draft Offer | ACCEPTED | Merchant owner can create/edit draft offers |
| 6.1C Submit Offer for Review + Lock Submitted Offers | ACCEPTED | Merchants submit offers; pending offers are locked |
| 6.1D-A Restrict Offer Form Category to Store Category | ACCEPTED | Merchant form category constrained to store category |
| 6.1D-G Persist Offer Subcategory in Backend/Database | ACCEPTED | Offer subcategory persisted |
| 6.1D-B Backend Validate Offer Category Against Store Category | ACCEPTED | Backend enforces store-category rule |
| 6.1E Offer Image Upload | ACCEPTED | Merchant can upload/link offer image |
| 6.1E-Polish Rich Offer Cards + Collapsible Dashboard Groups | ACCEPTED | Merchant dashboard status grouping and richer cards |
| 6.1E-Guardrails Image Validation + Unsaved Image Warning | ACCEPTED | Image guardrails and warnings |
| 6.1F Compact Offer Form Layout + Mobile Comfort | ACCEPTED | Merchant form compactness and comfort pass |
| 6.2A Admin Review Queue for Merchant Offers | ACCEPTED | Admin can review pending offers |
| 6.2B-B Merchant Rejection Reason Visibility | ACCEPTED / functionally accepted | Merchants can see rejection reason |
| 6.1G Merchant Offer Form Priority + Save Draft With Image | ACCEPTED | Save draft with image flow improved |
| 6.2C Merchant Offer Status Clarity | ACCEPTED | Merchant status clarity improvements |
| 6.2C-Fix-2 Guardrail Messages + Add Offer Button Separation | ACCEPTED | Merchant messaging and action separation |
| 6.2C-Fix-3 Rejected Save Success Next Action + Dashboard Navigation Polish | ACCEPTED WITH UX NOTE | Rejected edit/save flow improved; UX can be refined later |
| 6.2C-Fix-4 Post Submit Navigation from Merchant Edit Page | ACCEPTED WITH UX NOTE | Submit navigation improved; UX can be refined later |
| 6.3A Public Approved Offers Visibility | ACCEPTED | User App shows approved active offers only |
| 6.3A-Fix Public Offer Image URL Mapping | ACCEPTED | Public offer image URL mapping fixed |
| 6.3A-Fix-2 Render Public Offer Network Images in Cards and Details | ACCEPTED | Uploaded images render in cards/details |
| 6.3A-Fix-3 User App Placeholder & Mojibake Cleanup | ACCEPTED | No-image placeholder cleanup |
| 6.3A-Fix-4 Add Merchant Panel Link in User App Menu | ACCEPTED | User App menu opens Merchant Panel externally |
| 6.3A-Fix-5 User App Mobile UI Overflow & Bottom Sheet Audit | ACCEPTED | Share sheet overflow fixed |

## Current Local Testing Status

- Backend local API: WORKING on port `3000`.
- Merchant Panel on PC: WORKING on port `3001`.
- Admin Panel on PC: WORKING on port `3002`.
- User App Chrome: WORKING with local backend.
- Android debug APK: WORKING after rebuilding with PC IP dart defines.
- Public offer images: WORKING in APK after image URL and network render fixes.

## Public Visibility Rule

The User App should display only offers that are active and publicly valid. Draft, pending review, rejected, paused, expired, future scheduled, inactive store, and inactive category offers should not appear publicly.

## Ready for Third-Party Continuation

Start with:

- `operations/LOCAL_RUNBOOK.md`
- `operations/TEST_ACCOUNTS.md`
- `docs/OFFER_LIFECYCLE.md`
- `docs/USER_APP_PUBLIC_BROWSING.md`
- `docs/MERCHANT_PANEL_STATUS.md`
- `docs/ADMIN_PANEL_STATUS.md`
- `qa/MVP_SMOKE_TEST_CHECKLIST.md`
- `qa/IPHONE_UIUX_COMPATIBILITY_CHECKLIST.md`

## Not Production-Ready Yet

PENDING:

- production/staging deployment
- production domains and HTTPS
- production SMS/OTP setup
- production media storage/CDN
- physical iPhone testing
- Merchant Panel mobile login/access from phone
- final release handover package

## Known Limitations / Future Sprints

- KNOWN LIMITATION: Merchant Panel mobile login/access from phone did not work during founder testing. PC Merchant Panel works. Investigate port `3001`, Next.js dev server network access, frontend API URL, CORS/auth storage/mobile browser behavior, and Windows Firewall in a separate sprint.
- KNOWN LIMITATION: Physical iPhone testing is pending.
- KNOWN LIMITATION: Production/staging deployment is not done.
- TODO: Report-issue bottom sheet may need later safe-area/scroll cleanup.
- TODO: Merchant Panel mobile responsiveness/login should be separate from User App APK readiness.
