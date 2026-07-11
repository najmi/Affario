# Affario Project Remaining Phases Roadmap

**Document purpose:**  
This file is an interim roadmap for the remaining Affario development phases. It can be placed inside the Codex project repository as a reference for sprint planning, third-party developer onboarding, backlog review, and handover preparation.

**Recommended repository location:**  
`docs/PROJECT_PHASES_ROADMAP.md`

**Important instruction for Codex / future developers:**  
This roadmap is a planning reference, not a completed-feature list. Codex or any future developer may review, challenge, improve, reorder, or extend these phases if codebase analysis shows better sequencing or missing tasks. Do not mark any item as complete unless it has been implemented and manually verified.

---

## 1. Current Accepted Baseline

The following baseline is currently considered working or accepted based on manual verification and sprint reports:

- Backend runs locally.
- Merchant Panel works from PC.
- Admin Panel works from PC.
- User App works in Chrome.
- Android debug APK can load public offers when built with the PC IP.
- Merchant can create a draft offer.
- Merchant can upload an offer image.
- Merchant can submit an offer for review.
- Admin can approve or reject offers.
- Rejection reason is visible to merchant.
- Approved active offers appear publicly.
- Public offer images appear in User App cards and details.
- User App image placeholders were cleaned.
- Merchant Panel link exists in User App menu.
- User App share sheet overflow was fixed.
- Interim handover documentation was created.

### Known active limitations

- Merchant Panel mobile login/access from phone did not work during founder testing.
- PC Merchant Panel works.
- iPhone physical testing is pending.
- Production/staging deployment is not done.
- Some User App features may still be visual only or mock-based.
- Sharing, maps, filters, search, favorites, location, and some store actions require validation and/or implementation.
- Report-issue bottom sheet may need later safe-area/scroll cleanup.

---

## 2. Phase 7 — User App Feature Completion

### Sprint 7.0 — User App Feature Reality Audit

**Goal:** Audit the User App to identify what is real, what is mock, what is visual only, and what needs backend support.

**Scope:** Home screen, offers tab, search, filters, categories/subcategories, store page, offer details, share, maps/location, favorites, menu, error/empty/loading states.

**Deliverable:** A report listing working real features, mock/placeholder features, broken features, features needing backend work, features needing Flutter-only work, and recommended sprint order.

**Acceptance criteria:** Clear reality map of User App features. No code changes unless explicitly approved. Backlog becomes more accurate before implementing search/filters/maps.

---

### Sprint 7.1 — User App Real Search

**Goal:** Make search work on real public data.

**Scope:** Search by offer title, store name, and description keywords if available. Clear loading, empty, and error states. Avoid mock data.

**Acceptance criteria:** User searches for a word such as a store name or `قهوة`; matching real offers/stores appear; no silent failure; Arabic RTL remains clean.

---

### Sprint 7.2 — User App Real Filters

**Goal:** Make visible filters functional instead of purely visual.

**Scope:** Category filter, city/area filter if data is available, ending soon filter, newest filter, popular filter if popularity data exists, clear/reset filters, pagination or local filtering decision.

**Acceptance criteria:** User applies a filter and sees filtered real public offers; user can clear filters; empty state appears when no matching offers exist; filtering does not show draft/pending/rejected/expired offers.

---

### Sprint 7.3 — Category/Subcategory Browsing

**Goal:** Connect category and subcategory browsing to real data.

**Scope:** Category chips/cards, subcategory chips if available, selected category state, category-specific offer list, empty state for categories without active offers.

**Acceptance criteria:** Tapping a category displays only active public offers in that category; subcategory selection narrows results if implemented; UI remains Arabic RTL and mobile-friendly.

---

### Sprint 7.4 — Store Detail Completion

**Goal:** Complete the store detail experience using real public data.

**Scope:** Store logo/image, store name/category, branches, active public offers only, store contact if available, store location/map button if coordinates exist, share store button, empty state if no active offers.

**Acceptance criteria:** Store page shows real store data and only active public offers; store actions do not crash if phone/location data is missing; empty state is clear and Arabic.

---

### Sprint 7.5 — Maps & Location

**Goal:** Enable map/location behavior.

**Scope:** Open branch location in Google Maps, handle missing coordinates, handle location permission if “near me” is implemented, clarify “near me” when location is unavailable, avoid blocking app use if user denies location.

**Acceptance criteria:** Tapping a location button opens Google Maps or browser map; app handles missing coordinates gracefully; no app crash; no forced location requirement for browsing.

---

### Sprint 7.6 — Real Share Behavior

**Goal:** Make sharing behavior real and useful.

**Scope:** Native share or provider-specific share if supported, WhatsApp share, copy link, store share, offer share, Arabic share message format, local/testing link behavior documented, production/deep link limitation documented.

**Acceptance criteria:** User can share an offer or store; copy link works; share text is clear in Arabic; if production domain is missing, local/testing limitation is documented.

---

### Sprint 7.7 — Favorites / Saved Offers

**Goal:** Implement saved offers/stores/categories for MVP.

**Recommended MVP decision:** Use local storage because public user login is not currently part of MVP.

**Scope:** Save/unsave offer, favorites tab/page, optionally save stores/categories, handle expired/deleted offers, empty state.

**Acceptance criteria:** User saves an offer and sees it in favorites; user can remove it; saved state persists after app restart; expired/unavailable offer behavior is clear.

---

### Sprint 7.8 — User App Error, Empty, Offline States

**Goal:** Improve all user-facing loading, empty, network, and offline states.

**Scope:** No offers, no search results, no internet, server unreachable, retry button, debug-only API host hint if useful during local testing, Arabic text quality.

**Acceptance criteria:** User understands what went wrong; retry works where appropriate; no silent empty screens; no technical stack traces shown to normal users.

---

## 3. Phase 8 — Merchant Panel Completion

### Sprint 8.1 — Merchant Panel Mobile Access/Login Investigation

**Goal:** Fix or clearly diagnose why Merchant Panel mobile access/login did not work from phone.

**Scope:** Check `http://<PC_IP>:3001` access from phone, `NEXT_PUBLIC_AFFARIO_API_BASE_URL`, whether frontend still calls localhost, CORS/auth/localStorage behavior, Next.js dev server accessibility, Windows Firewall/port 3001, and mobile browser login responsiveness.

**Acceptance criteria:** Merchant Panel opens from phone and merchant login works from phone, or the exact blocker is documented with a fix plan. PC Merchant Panel remains working.

---

### Sprint 8.2 — Merchant Panel Mobile Responsive Polish

**Goal:** Make Merchant Panel usable on mobile browser.

**Scope:** Dashboard cards, offer groups, offer form, image upload, submit/rejected messages, no horizontal overflow, touch targets.

**Acceptance criteria:** Merchant can reasonably view and manage offers from phone browser; layout does not overflow horizontally; main actions remain reachable.

---

### Sprint 8.3 — Merchant Panel Offer Form Final Validation UX

**Goal:** Improve form validation and Arabic user messages.

**Scope:** Missing title, invalid dates, end date before start date, image type/size errors, missing branch when branch scope is selected, category/subcategory validation messages, save/submit error clarity.

**Acceptance criteria:** Merchant sees clear Arabic validation messages; invalid forms are blocked safely; valid forms still save/submit correctly.

---

### Sprint 8.4 — Merchant Store & Branch Management Review

**Goal:** Decide and implement minimum store/branch management needed for MVP.

**Scope:** Store data view, store contact number, branch list, branch location/coordinates, basic edit ability if allowed, admin-controlled vs merchant-controlled fields.

**Acceptance criteria:** Clear decision on what merchant can edit; store/branch data needed for maps and store pages is available; no unauthorized merchant edits.

---

## 4. Phase 9 — Admin Panel Completion

### Sprint 9.1 — Admin Review Queue Polish

**Goal:** Improve admin review efficiency.

**Scope:** Filter by store, filter by status, search offer/store, sort newest first, counters, clear empty states.

**Acceptance criteria:** Admin can find pending offers quickly; review queue remains mobile-friendly; approve/reject still works.

---

### Sprint 9.2 — Admin Content Moderation Rules

**Goal:** Document and/or implement rules for offer moderation.

**Scope:** Bad image, misleading title, missing discount details, wrong dates, inappropriate content, store/category mismatch, rejection reason templates.

**Acceptance criteria:** Admin has clear rules; rejection reasons are consistent; merchant understands why offer was rejected.

---

### Sprint 9.3 — Admin Store/Merchant Management

**Goal:** Add or document admin ability to manage stores/merchants.

**Scope:** Store list, store active/inactive status, store category, merchant account association, basic merchant status, future onboarding process.

**Acceptance criteria:** Admin can understand/manage stores required for MVP operations; public visibility respects inactive store/category rules.

---

### Sprint 9.4 — Admin Audit & Security Visibility

**Goal:** Improve visibility into important administrative actions.

**Scope:** Who approved an offer, who rejected an offer, who changed status, who uploaded/changed image, timestamps, audit log documentation or UI if available.

**Acceptance criteria:** Key admin actions are traceable or clearly listed as a future requirement; security/handover docs reflect current state.

---

## 5. Phase 10 — Backend/API Hardening

### Sprint 10.1 — Public API Final Filtering Audit

**Goal:** Verify public APIs expose only eligible offers.

**Scope:** Approved/active only, start/end date validity, store active, branch active, category active, exclude draft/pending/rejected/expired/future scheduled, pagination.

**Acceptance criteria:** No private or invalid offer appears publicly; API behavior is documented and tested.

---

### Sprint 10.2 — Search/Filter API Support

**Goal:** Support User App search and filters from backend if frontend-only filtering is insufficient.

**Scope:** `q`, `categoryId`, `subcategoryId`, `cityId`, `areaId`, `storeId`, `endingSoon`, sorting, pagination.

**Acceptance criteria:** User App can request filtered/search results efficiently; results remain public-safe; API documented.

---

### Sprint 10.3 — Media/Public Upload Security Audit

**Goal:** Audit media handling and public upload serving.

**Scope:** Max file size, MIME type, extension, path traversal protection, public URL generation, fallback images, future thumbnail plan.

**Acceptance criteria:** Unsafe files are blocked; public images load reliably; risks and future thumbnail plan documented.

---

### Sprint 10.4 — Auth/RBAC Final Audit

**Goal:** Verify role-based access controls.

**Scope:** Merchant owner, merchant staff, admin, superadmin, unauthorized direct API calls, token/session behavior, mobile browser behavior.

**Acceptance criteria:** Staff cannot perform owner-only actions; merchants cannot access other merchants’ data; admin endpoints are protected; findings documented.

---

## 6. Phase 11 — Mobile / iPhone / Android UI QA

### Sprint 11.1 — Android APK Full UI QA

**Goal:** Full Android APK QA.

**Scope:** Home, offers, details, share, store page, menu, Merchant Panel link, loading/error states, small and large Android screens.

**Acceptance criteria:** No major overflow; core public browsing flow works; bugs listed or fixed.

---

### Sprint 11.2 — iPhone UI/UX Compatibility Review

**Goal:** Apply iPhone compatibility checklist as much as possible without physical iPhone access.

**Scope:** Safe areas, notch/dynamic island, home indicator, bottom sheets, RTL, text scaling, Safari/external links, local network permission considerations, iPhone SE / standard / Pro Max matrix.

**Acceptance criteria:** iPhone checklist reviewed; code/docs updated if safe; physical iPhone testing remains marked as pending.

---

### Sprint 11.3 — Arabic RTL Text & Mojibake Full Audit

**Goal:** Clean Arabic text across all apps.

**Scope:** User App, Merchant Panel, Admin Panel, errors, empty states, buttons, placeholders, mojibake/corrupted Arabic.

**Acceptance criteria:** No visible corrupted Arabic in tested flows; Arabic is professional and RTL-friendly.

---

### Sprint 11.4 — Accessibility & Touch Target Polish

**Goal:** Improve usability and accessibility.

**Scope:** Touch target size, button spacing, text readability, contrast, text scaling, scroll comfort, bottom navigation.

**Acceptance criteria:** UI is more comfortable on phone; main actions are easy to tap; no major readability issue.

---

## 7. Phase 12 — Production / Deployment Preparation

### Sprint 12.1 — Environment Configuration

**Goal:** Separate local, staging, and production configuration.

**Scope:** API base URL, Merchant Panel URL, Admin Panel URL, environment examples, Flutter dart-defines, Next/Nest environment variables.

**Acceptance criteria:** Local/staging/production setup is clear; no localhost in production builds; no secrets committed.

---

### Sprint 12.2 — Deployment Plan

**Goal:** Prepare hosting/deployment architecture.

**Scope:** Backend hosting, PostgreSQL hosting, upload/media storage, Merchant Panel hosting, Admin Panel hosting, domains/subdomains, HTTPS, basic CI/CD notes.

**Possible future domains:** `api.affario.ly`, `merchant.affario.ly`, `admin.affario.ly`

**Acceptance criteria:** A third party can understand how to deploy the project; major production decisions are documented.

---

### Sprint 12.3 — Production Security Checklist

**Goal:** Prepare security requirements before public release.

**Scope:** Remove demo credentials, restrict CORS, HTTPS only, secrets management, upload security, admin access restriction, rate limiting, logging and monitoring.

**Acceptance criteria:** No obvious insecure local/demo settings remain for production; security checklist is documented.

---

### Sprint 12.4 — Backup & Operations Plan

**Goal:** Define operational continuity.

**Scope:** Database backup, restore procedure, media backup, logs, error monitoring, admin recovery, incident checklist.

**Acceptance criteria:** Operations plan exists; restore process is described; critical data risk is reduced.

---

## 8. Phase 13 — Final QA & Handover

### Sprint 13.1 — End-to-End MVP QA

**Goal:** Run full MVP flow.

**Scope:** Merchant login, create offer, upload image, submit, admin approve, User App displays offer, search/filter/category, maps, share, store page, reject/resubmit, staff read-only, public exclusions.

**Acceptance criteria:** Full MVP path works; bugs are listed with severity; release readiness is clear.

---

### Sprint 13.2 — Bug Fix Batch

**Goal:** Fix bugs found in full QA.

**Scope:** To be defined from Sprint 13.1 results.

**Acceptance criteria:** Critical/high bugs fixed; medium/low bugs either fixed or documented.

---

### Sprint 13.3 — Final Handover Documentation

**Goal:** Update all docs to final verified state.

**Scope:** Architecture, setup, runbook, API overview, database notes, known limitations, deployment notes, QA status, next roadmap.

**Acceptance criteria:** Documentation matches actual verified project state; third party can continue development without guesswork.

---

### Sprint 13.4 — Third-Party Developer Start Guide

**Goal:** Create a clear start guide for any new developer.

**Recommended file:** `START_HERE.md`

**Scope:** Project map, first commands, first checks, common mistakes, where to start, what not to change without approval, how to continue sprint development.

**Acceptance criteria:** New developer can understand the project within one session; handover is clear and practical.

---

## 9. Recommended Sprint Order From Now

1. Sprint 7.0 — User App Feature Reality Audit
2. Sprint 7.1 — User App Real Search
3. Sprint 7.2 — User App Real Filters
4. Sprint 7.3 — Category/Subcategory Browsing
5. Sprint 7.5 — Maps & Location
6. Sprint 7.6 — Real Share Behavior
7. Sprint 7.7 — Favorites / Saved Offers
8. Sprint 8.1 — Merchant Panel Mobile Access/Login Investigation
9. Sprint 8.2 — Merchant Panel Mobile Responsive Polish
10. Sprint 9.1 — Admin Review Queue Polish
11. Sprint 10.1 — Public API Final Filtering Audit
12. Sprint 10.2 — Search/Filter API Support if needed
13. Sprint 11.1 — Android APK Full UI QA
14. Sprint 11.2 — iPhone UI/UX Compatibility Review
15. Sprint 11.3 — Arabic RTL Text & Mojibake Full Audit
16. Sprint 12.1 — Environment Configuration
17. Sprint 12.2 — Deployment Plan
18. Sprint 12.3 — Production Security Checklist
19. Sprint 13.1 — End-to-End MVP QA
20. Sprint 13.2 — Bug Fix Batch
21. Sprint 13.3 — Final Handover Documentation
22. Sprint 13.4 — Third-Party Developer Start Guide

---

## 10. Suggested Codex Review Task

Codex may later be asked to review this roadmap with the following instruction:

> Review `docs/PROJECT_PHASES_ROADMAP.md` against the current Affario codebase and documentation. Identify missing sprints, wrongly ordered tasks, dependencies, duplicated items, and any features that are already implemented or not feasible. Do not modify source code. Propose an improved sprint sequence with rationale.

---

## 11. Important Rules for Future Sprints

- Keep one sprint focused on one problem.
- Do not mix User App, Merchant Panel, Admin Panel, Backend, and Database changes unless required.
- Avoid broad refactors while core MVP is still stabilizing.
- Do not accept sprint reports without manual verification for user-visible behavior.
- Always document known limitations honestly.
- Do not mark production readiness until deployment, security, QA, and environment configuration are complete.
- Use Affario with double “f” everywhere.
