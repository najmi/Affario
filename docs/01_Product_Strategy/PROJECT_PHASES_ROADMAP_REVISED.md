# Affario Project Remaining Phases Roadmap — Revised

**Document status:** Revised after Codex roadmap review  
**Recommended repository location:** `docs/PROJECT_PHASES_ROADMAP.md`  
**Purpose:** This roadmap defines the remaining Affario project phases and sprint order required to move from the current working MVP flow toward launch readiness, QA readiness, deployment readiness, and final handover.

> This roadmap is a planning reference, not a completed-feature list. Future Codex sessions or third-party developers may review, improve, reorder, or extend it after inspecting the current codebase. Do not mark an item complete unless it has been implemented and manually verified.

---

## 1. Current Accepted Baseline

The following are considered accepted or working based on sprint reports and founder manual verification:

- Backend works locally.
- Merchant Panel works from PC.
- Admin Panel works from PC.
- User App works in Chrome.
- Android debug APK can load public offers when built with PC IP dart-defines.
- Merchant can create a draft offer.
- Merchant can upload an offer image.
- Merchant can submit an offer for admin review.
- Admin can approve or reject offers.
- Rejection reason is visible to merchant.
- Approved active offers appear publicly.
- Public offer images appear in User App cards, details, and store-related offer views.
- User App no-image placeholders were cleaned.
- Merchant Panel link exists in the User App menu.
- User App share bottom sheet overflow was fixed.
- Interim handover documentation was created.

---

## 2. Known Active Limitations

These are known active gaps and must not be represented as complete:

- Merchant Panel mobile login/access from phone did not work during founder testing.
- PC Merchant Panel works.
- Physical iPhone testing is pending.
- Production/staging deployment is not done.
- Search screen still uses mock data.
- Favorites screen is still logged-out/visual only.
- Deals tab search field and filter chips are visual/read-only.
- Maps/location actions are still placeholder snackbars.
- Native share/provider-specific share is not implemented.
- Some User App features may still be visual-only or mock-based.
- Report-issue bottom sheet may need later safe-area/scroll cleanup.
- Search/filter/favorites scope needs API/product confirmation before implementation.

---

## 3. Key Review Findings Incorporated

The original roadmap was directionally correct but had ordering friction. This revision incorporates the following corrections:

### Already implemented or partly implemented

- Public approved offer visibility is accepted and working.
- Public offer images in cards/details are accepted and working.
- Home category tap already calls `fetchOffers(categoryId: ...)`; category browsing should be polish/completion, not first implementation.
- Share sheet exists and overflow is fixed; future share work should mean native/provider integration.
- Store detail already loads public store data and active offers; future work should be QA/polish and data-quality completion.

### Still mock/visual

- Search screen uses `mockDeals`, `mockStores`, and `mockCategories`.
- Favorites screen is visual/logged-out only.
- Deals tab search field and filters are visual/read-only.
- Maps/location actions are placeholder snackbars.
- Native share/provider-specific share is not implemented.

### Dependency corrections

- Search and filters depend on confirming public API query/filter support first.
- Maps depend on branch/store coordinates and data completeness.
- Favorites require a product decision: local-only MVP favorites vs authenticated backend/OTP favorites.
- Environment configuration should happen before final E2E QA.
- Arabic mojibake audit should happen before deeper mobile QA.

---

## 4. Revised Recommended Sprint Sequence

### Sprint 7.0 — User App Reality + API Contract Audit

**Goal:**  
Confirm what is real, what is mock, what is visual-only, and what API support exists before implementing search, filters, maps, favorites, or share.

**Scope:**

- User App home.
- Deals tab.
- Search screen.
- Categories/subcategories.
- Store detail.
- Offer detail.
- Share flows.
- Maps/location actions.
- Favorites screen.
- Menu.
- Error/empty/loading states.
- Public API contract:
  - `/public/home`
  - `/public/offers`
  - `/public/offers/:id`
  - `/public/stores`
  - `/public/stores/:id`

**Deliverable:**

- Reality audit report.
- API capability report.
- Mock/visual-only list.
- Backend-required vs Flutter-only work list.
- Recommended next sprint order.

**Acceptance criteria:**

- Clear list of real vs mock features.
- Clear API parameter support status.
- No implementation assumptions.
- No source code changes unless explicitly requested.

---

### Sprint 10.1 — Public API Filtering/Search Capability Audit

**Goal:**  
Verify public API capability before wiring User App search and filters.

**Scope:**

- Confirm whether `/public/offers` supports:
  - `q`
  - `categoryId`
  - `subcategoryId`
  - `storeId`
  - `cityId`
  - `areaId`
  - `sort`
  - `pagination`
  - `endingSoon`
- Confirm public exclusions still work:
  - no draft
  - no pending
  - no rejected
  - no expired
  - no future scheduled if not intended
  - no inactive stores/categories/branches

**Acceptance criteria:**

- API capability is documented.
- Gaps are listed.
- Search/filter implementation path is clear.

---

### Sprint 7.1 — User App Search Integration

**Goal:**  
Replace mock search with real public data after API support is confirmed.

**Scope:**

- Search by offer title.
- Search by store name.
- Search by description if supported.
- Loading/empty/error states.
- No mock search results.

**Acceptance criteria:**

- Search results come from public API or clearly documented supported source.
- Empty state appears when no results match.
- Arabic RTL remains clean.

---

### Sprint 7.2 — User App Filters + Sort Integration

**Goal:**  
Wire existing Deals tab chips/filters to real data.

**Scope:**

- Category filter.
- Area/city filter if supported.
- Newest sort.
- Ending soon if supported.
- Popular sort only if reliable popularity metrics exist.
- Clear/reset filters.

**Acceptance criteria:**

- Existing visual filter controls affect real public results.
- Unsupported filters are hidden, disabled, or documented.
- Draft/pending/rejected/expired offers remain excluded.

---

### Sprint 7.3 — Category/Subcategory Browsing Polish

**Goal:**  
Complete and polish category browsing using the existing categoryId flow.

**Scope:**

- Build on existing Home category tap behavior.
- Improve selected category state.
- Add subcategory flow only if UX and backend support exist.
- Empty states for categories/subcategories without offers.

**Acceptance criteria:**

- Tapping a category reliably shows active public offers in that category.
- Subcategory behavior is implemented only if supported.
- No mock category results remain in active flows.

---

### Sprint 7.4 — Store Detail Completion + Data Quality Audit

**Goal:**  
Polish store detail and identify missing store/branch data before maps.

**Scope:**

- Store logo/image.
- Store name/category.
- Branches.
- Active public offers.
- Contact fields if available.
- Location fields if available.
- Missing data report.

**Acceptance criteria:**

- Store detail shows real data cleanly.
- Only active public offers show.
- Missing contact/location/coordinate gaps are documented.

---

### Sprint 8.1 — Merchant Panel Mobile Access/Login Investigation

**Goal:**  
Diagnose and fix or clearly document why Merchant Panel mobile access/login did not work from phone.

**Scope:**

- Phone access to `http://<PC_IP>:3001`.
- Next.js dev server behavior.
- `NEXT_PUBLIC_AFFARIO_API_BASE_URL`.
- Whether frontend still calls localhost.
- Firewall/port 3001.
- CORS.
- Auth/localStorage/mobile browser behavior.
- Login responsiveness.

**Acceptance criteria:**

- Merchant Panel login works from phone, or exact blocker is documented with a specific fix plan.
- PC Merchant Panel remains working.

---

### Sprint 8.2 — Merchant Panel Mobile Responsive Polish

**Goal:**  
Make Merchant Panel usable from phone browser after access/login is resolved.

**Scope:**

- Dashboard layout.
- Offer cards/groups.
- Offer form.
- Image upload.
- Submit/rejected states.
- No horizontal overflow.
- Touch targets.

**Acceptance criteria:**

- Merchant can reasonably manage offers from mobile browser.
- No major mobile layout breakage.
- Main actions are reachable.

---

### Sprint 11.3 — Arabic RTL + Mojibake Audit Across Apps

**Goal:**  
Clean corrupted Arabic and improve RTL text before deeper QA.

**Scope:**

- User App.
- Merchant Panel.
- Admin Panel.
- Placeholders.
- Errors.
- Buttons.
- Empty states.
- Mojibake/corrupted strings.

**Acceptance criteria:**

- No visible corrupted Arabic in tested flows.
- Arabic labels and messages are professional and readable.
- RTL alignment remains correct.

---

### Sprint 7.8 — User App Error/Empty/Offline State Polish

**Goal:**  
Improve all user-facing loading, empty, and network states.

**Scope:**

- Backend unavailable.
- Retry behavior.
- Empty categories.
- Empty search.
- Empty filters.
- Image failures.
- No internet.
- Local debug API host hint if safe.

**Acceptance criteria:**

- User understands whether there are no results or the server is unreachable.
- Retry is available where useful.
- No silent empty screens.

---

### Sprint 7.5 — Maps & Location MVP

**Goal:**  
Implement simple external map behavior only after store/branch coordinate quality is confirmed.

**Scope:**

- External Google Maps/browser map links.
- Missing coordinate fallback.
- No “near me” ranking yet.
- No forced location requirement.
- Location permission UX only if strictly needed.

**Acceptance criteria:**

- Tapping a map/location action opens a valid map when coordinates exist.
- Missing coordinates show a clear message.
- No placeholder snackbar remains for implemented map actions.

---

### Sprint 7.6 — Real Share Behavior

**Goal:**  
Make sharing functional beyond visual share UI.

**Recommended approach:**  
Start with native OS share and copy-link. Provider-specific WhatsApp/Facebook can be added later if needed.

**Scope:**

- Native OS share if package/platform setup is acceptable.
- Copy link.
- Arabic share message.
- Offer share.
- Store share.
- Local/testing link limitation documented if no production domain/deep links exist.

**Acceptance criteria:**

- User can share offer/store content.
- Copy link works.
- Share text is useful and Arabic.
- No claim of production deep links unless configured.

---

### Favorites Product Decision Sprint

**Goal:**  
Decide favorites architecture before implementation.

**Decision required:**

- Option A: Local-only favorites MVP.
- Option B: Authenticated backend favorites using OTP/user APIs if already implemented.
- Option C: Hybrid or deferred.

**Review points:**

- Whether backend OTP/favorites APIs exist.
- Whether public user login is in MVP.
- Whether logged-out favorites are acceptable for launch.
- Data migration implications.

**Deliverable:**

- Product decision.
- Implementation sprint choice:
  - Sprint 7.7A — Local Favorites MVP
  - Sprint 7.7B — Authenticated Favorites via User OTP APIs

---

### Sprint 7.7A — Local Favorites MVP

**Use only if product decision selects local-only MVP.**

**Scope:**

- Save/unsave offers.
- Favorites tab.
- Local persistence.
- Expired/unavailable offer behavior.
- Empty state.

**Acceptance criteria:**

- Saved offers persist after app restart.
- User can remove favorites.
- No login required.

---

### Sprint 7.7B — Authenticated Favorites via User OTP APIs

**Use only if product decision selects backend-authenticated favorites.**

**Scope:**

- User OTP login if available and in scope.
- Save/unsave via backend.
- Favorites sync.
- Logged-out behavior.
- Error states.

**Acceptance criteria:**

- User can authenticate if required.
- Favorites sync with backend.
- Logged-out UX is clear.

---

### Sprint 9.1 — Admin Review Queue Polish

**Goal:**  
Improve admin review queue efficiency.

**Scope:**

- Filter by store.
- Filter by status.
- Search by offer/store.
- Sort newest.
- Counters.
- Empty states.

**Acceptance criteria:**

- Admin can quickly locate pending/rejected/approved offers.
- Approve/reject remains working.

---

### Sprint 9.2 — Admin Moderation Rules

**Goal:**  
Define and optionally expose consistent moderation rules.

**Scope:**

- Bad image.
- Misleading title.
- Missing discount details.
- Wrong dates.
- Inappropriate content.
- Store/category mismatch.
- Rejection reason templates.

**Acceptance criteria:**

- Admin has clear review guidance.
- Rejection reasons are consistent and merchant-readable.

---

### Sprint 9.3 — Admin Store/Merchant Management Scoping

**Goal:**  
Decide minimal admin store/merchant management needed for MVP operations.

**Scope:**

- Store list.
- Store active/inactive.
- Store category.
- Merchant association.
- Merchant account status.
- Onboarding flow requirements.

**Acceptance criteria:**

- MVP admin operations scope is clear.
- Missing admin management functions are listed or implemented in follow-up.

---

### Sprint 10.3 — Media/Public Upload Security Audit

**Goal:**  
Validate media handling and public image safety.

**Scope:**

- Size limit.
- MIME type.
- Extension handling.
- Path traversal protection.
- Public URL behavior.
- Fallback images.
- Future thumbnails.

**Acceptance criteria:**

- Media risks are documented or fixed.
- Public image behavior remains working.
- Thumbnail plan is documented.

---

### Sprint 10.4 — Auth/RBAC Final Audit

**Goal:**  
Verify role-based access and direct API protections.

**Scope:**

- Merchant owner.
- Merchant staff.
- Admin.
- Superadmin.
- Direct API access.
- Session/token behavior.
- Mobile browser auth behavior.

**Acceptance criteria:**

- Staff cannot perform owner actions.
- Merchants cannot access other merchants’ data.
- Admin endpoints are protected.
- Findings are documented.

---

### Sprint 12.1 — Environment Configuration

**Goal:**  
Define local, staging, and production environment configuration.

**Scope:**

- Backend API URL.
- Merchant Panel URL.
- Admin Panel URL.
- Flutter dart-defines.
- Next/Nest environment variables.
- `.env.example` style documentation if applicable.
- No localhost in production.

**Acceptance criteria:**

- Environment setup is clear.
- Local/staging/production can be distinguished.
- No secrets are committed.

---

### Sprint 12.2 — Deployment Plan

**Goal:**  
Define hosting/deployment architecture.

**Scope:**

- Backend hosting.
- PostgreSQL hosting.
- Upload/media storage.
- Merchant Panel hosting.
- Admin Panel hosting.
- Domains/subdomains.
- HTTPS.
- Basic CI/CD notes.

**Possible future domains:**

- `api.affario.ly`
- `merchant.affario.ly`
- `admin.affario.ly`

**Acceptance criteria:**

- A third-party can understand how to deploy the project.
- Deployment dependencies and open decisions are documented.

---

### Sprint 12.3 — Production Security Checklist

**Goal:**  
Prepare security requirements before release.

**Scope:**

- Remove demo credentials.
- Restrict CORS.
- HTTPS only.
- Secrets management.
- Upload security.
- Admin access restrictions.
- Rate limiting.
- Logging/monitoring.

**Acceptance criteria:**

- Production risks are documented.
- No known insecure local/demo setting is treated as production-ready.

---

### Sprint 12.4 — Backup & Operations Plan

**Goal:**  
Define operational continuity.

**Scope:**

- Database backup.
- Restore procedure.
- Media backup.
- Logs.
- Error monitoring.
- Admin recovery.
- Incident checklist.

**Acceptance criteria:**

- Backup/restore plan exists.
- Critical operational risks are documented.

---

### Sprint 11.1 — Android APK Full UI QA

**Goal:**  
Run full Android APK UI pass after core UX fixes and environment configuration.

**Scope:**

- Home.
- Offers.
- Search.
- Filters.
- Categories.
- Store page.
- Offer detail.
- Share.
- Maps.
- Favorites.
- Menu.
- Error states.
- Small and large Android screens.

**Acceptance criteria:**

- Major Android UI issues are fixed or listed with severity.
- APK behavior matches expected MVP state.

---

### Sprint 11.2 — iPhone UI/UX Compatibility Review

**Goal:**  
Review iPhone compatibility as far as possible without physical iPhone access.

**Scope:**

- Safe areas.
- Notch/dynamic island.
- Home indicator.
- Bottom sheets.
- RTL.
- Text scaling.
- Safari/external links.
- Local network permission considerations.
- iPhone SE / standard / Pro Max matrix.

**Acceptance criteria:**

- iPhone checklist reviewed and updated.
- Safe low-risk layout fixes are applied if found.
- Physical iPhone testing remains clearly marked as pending.

---

### Sprint 13.1 — End-to-End MVP QA

**Goal:**  
Run the full MVP flow after feature completion and environment preparation.

**Scope:**

- Merchant login.
- Create offer.
- Upload image.
- Submit.
- Admin approve.
- Admin reject/resubmit.
- User App visibility.
- Search/filter/category.
- Maps.
- Share.
- Favorites.
- Store page.
- Staff read-only.
- Public exclusions.

**Acceptance criteria:**

- Full MVP path works.
- Bugs are listed with severity.
- Release readiness is clear.

---

### Sprint 13.2 — Bug Fix Batch

**Goal:**  
Fix bugs found in Sprint 13.1.

**Scope:**  
Defined by QA findings.

**Acceptance criteria:**

- Critical/high bugs fixed.
- Medium/low bugs fixed or documented.
- Regression checks pass.

---

### Sprint 13.3 — Final Handover Documentation

**Goal:**  
Update all docs to match the final verified project state.

**Scope:**

- Architecture.
- Setup.
- Runbook.
- API overview.
- Database notes.
- Known limitations.
- Deployment notes.
- QA status.
- Next roadmap.

**Acceptance criteria:**

- Documentation matches verified state.
- No false production-readiness claims.
- Third-party continuation is practical.

---

### Sprint 13.4 — Third-Party Developer Start Guide

**Goal:**  
Create a clear start guide for any new developer.

**Recommended file:**  
`START_HERE.md`

**Scope:**

- Project map.
- First commands.
- First checks.
- Common mistakes.
- Where to start.
- What not to change without approval.
- How to continue sprint development.

**Acceptance criteria:**

- New developer can understand and start the project quickly.
- Handover is clear and practical.

---

## 5. Deferred / Conditional Items

These should not be implemented until prerequisites are resolved:

### Popular filter

Only implement if reliable popularity metrics are persisted and exposed.

### Near me ranking

Defer until:

- branch/store coordinates are reliable
- location permission UX is decided
- backend or frontend distance sorting approach is selected

### Provider-specific WhatsApp/Facebook sharing

Start with native OS share/copy link first. Add provider-specific sharing only if packages/platform config and production links justify it.

### Backend authenticated favorites

Do not implement unless product decision confirms public user login/OTP is part of MVP.

---

## 6. Suggested Immediate Next Sprint

**Recommended next sprint:**

`Sprint 7.0 — User App Reality + API Contract Audit`

**Why:**  
This prevents wasted work on search/filter/maps/favorites by confirming:

- what is already real
- what is mock
- what is visual-only
- what backend APIs already support
- whether favorites/OTP APIs are in scope
- what should be implemented in Flutter vs backend

---

## 7. Suggested Codex Review Instruction

Use this prompt later if needed:

> Review `docs/PROJECT_PHASES_ROADMAP.md` against the current Affario codebase and documentation. Identify missing sprints, wrongly ordered tasks, dependencies, duplicated items, and any features that are already implemented or not feasible. Do not modify source code. Propose an improved sprint sequence with rationale.

---

## 8. Future Sprint Rules

- Keep each sprint focused.
- Do not mix User App, Merchant Panel, Admin Panel, Backend, and Database changes unless there is a clear dependency.
- Run audit/contract sprints before implementing features with unclear backend support.
- Do not accept sprint reports without manual verification for user-visible behavior.
- Mark known limitations honestly.
- Do not claim iPhone compatibility until physically tested.
- Do not claim production readiness until deployment, security, QA, and environment work are complete.
- Always use **Affario** with double “f”.
