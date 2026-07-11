# Implementation Notes

## Sprint 1 Update

Created the initial Flutter User App UI shell for Affario. Affario, with double
`f`, remains the approved product name.

## Implemented

- Flutter project files under `apps/user_app`.
- Material app with title `Affario`, no debug banner, centralized theme, and
  Arabic RTL direction.
- Bottom navigation with the final approved visual order:
  `القائمة | المفضلة | الرئيسية | المتاجر | العروض`.
- Static Home screen using the approved direction:
  branding, Tripoli area selector, notification/search icons, daily intent
  prompt, category cards, campaign banner, smart chips, and featured mock deals.
- Static Store Details screen:
  cover placeholder, logo placeholder, store metadata, follow/share/location
  actions, deal cards, no active deals state, missing location placeholder, and
  claim store link.
- Deal Details bottom sheet:
  image placeholder, discount badge, favorite/share actions, title, store,
  expiry, area, category, availability note, primary action, secondary actions,
  and report issue entry point.
- Placeholder screens for Deals, Stores, Favorites, Menu, Search, Location,
  Login, OTP, and Request Store.
- Reusable widgets for deal cards, store cards, category cards, smart chips,
  empty states, and section headers.
- Mock data for deals, stores, categories, and Tripoli areas.

## Still Mock or Static

- No backend calls.
- No real auth or OTP verification.
- No database access.
- No image storage integration.
- No analytics, notifications, or persistence.
- Forms and action buttons are placeholders only.

## Technical Decisions Locked

- User mobile app: Flutter.
- Merchant web panel: Next.js / React.
- Super admin web panel: Next.js / React.
- Backend API: NestJS.
- Database: PostgreSQL.
- API style: REST first.
- Image storage: S3-compatible storage later.
- User auth: phone OTP.
- Merchant/Admin auth: email/password first, OTP later if needed.

## What Remains Open

- OTP provider.
- Hosting provider.
- Exact S3-compatible storage provider.
- Whether merchant/admin panels share internal packages or remain fully
  separate codebases.
- Whether public deal pages are in MVP or Should Have.
- Push notification provider and timing.

## Run the Flutter App

From `apps/user_app`:

```powershell
flutter pub get
flutter run
```

Optional verification:

```powershell
flutter analyze
```

## Skeleton Guardrails

- No business features were implemented.
- No backend routes were created.
- No database migrations were created beyond existing placeholders.
- Approved Home, Store Details, and Deal Details screens were extended with
  static mock UI only, not redesigned from scratch.

## Sprint 3.0 Recommended Next Sprint

Sprint 1.1 - User App Missing Screens and States.

## Flutter Web Launch Fix

Fixed the Flutter web launch setup for `apps/user_app`.

- Ran `flutter create --platforms=web .`; the command timed out, but it created
  the Flutter web project files, metadata, `.dart_tool` package config, and
  `pubspec.lock`.
- Added the generated `web/` support files and updated web metadata to use the
  approved product name `Affario`.
- Fixed the current Flutter compile error by changing `cardTheme` from
  `CardTheme` to `CardThemeData` in the centralized app theme.
- Replaced the generated default widget test that referenced `MyApp` with an
  Affario shell smoke test.
- Cleaned analyzer issues from deprecated color opacity and radio-list usage.

## Verification Notes

- `flutter pub get` succeeded from `apps/user_app`.
- `flutter analyze` succeeded with `No issues found!`.
- `flutter run -d chrome --web-port 53721` launched the app in Chrome. The
  command remains active as the Flutter debug server, as expected for
  `flutter run`.
- `dart analyze` was also run with Dart app-data redirected into the workspace
  and completed with `No issues found!`.
- No backend, API, auth, or database code was added.

## Sprint 1.0B Visual Alignment Update

Improved the static/mock Flutter user app visuals to more closely match the
approved Affario reference direction while preserving the existing shell,
Arabic RTL setup, mock-only behavior, and final bottom navigation order.

- Home now has tighter mobile spacing, centered Affario branding, soft circular
  notification/search buttons, stronger category cards, a promotional campaign
  banner, polished smart chips, and image-led featured deal cards.
- Category cards now use Material icons instead of emoji-like glyphs.
- Deal cards now use large gradient image placeholders, red discount badges,
  favorite actions, and clearer metadata hierarchy.
- Deal Details bottom sheet now uses a large image-led hero block, floating
  favorite/share buttons, red discount badge, rounded top corners, and improved
  spacing.
- Web rendering is constrained to a mobile-like max width so Chrome does not
  stretch the app into a desktop page.
- Clean Arabic text was restored across the user app mock screens.
- No backend, API, auth, database, or network image code was added.

## Sprint 1.0B Verification

- `flutter pub get` succeeded from `apps/user_app`.
- `flutter analyze` succeeded with `No issues found!`.
- `flutter run -d chrome --web-port 53721` launched the app in Chrome and
  started the Flutter debug service successfully.
- The temporary Flutter/Dart verification processes were stopped after launch
  confirmation.

## Sprint 1.0C Final Visual Polish

Polished the existing static/mock Home screen and Deal Details bottom sheet
without changing product decisions, bottom navigation, RTL setup, or mock-only
behavior.

- Home header now keeps Affario centered, the city chip below it, notification
  on the left, and search on the right.
- Home top spacing was adjusted to sit comfortably inside the existing SafeArea.
- Categories now use a horizontal scroll rail with larger cards and an
  `عرض كل الفئات` link.
- Campaign banner keeps the approved neutral copy and now includes a stronger
  deal/tag visual block with safer spacing.
- Featured deal card image height and text spacing were balanced to reduce
  vertical heaviness while keeping the image-led direction.
- Deal Details bottom sheet initial height and hero image height were reduced
  so the image, discount badge, title, and store name appear sooner.
- No backend, API, auth, database, or network image code was added.

## Sprint 1.0C Verification

- `flutter pub get` succeeded from `apps/user_app`.
- `flutter analyze` succeeded with `No issues found!`.
- `flutter run -d chrome --web-port 53721` launched the app in Chrome and
  started the Flutter debug service successfully.
- Temporary Flutter/Dart verification processes and launch logs were cleaned up.

## Sprint 1.0D Home Offer Card Correction

Adjusted only the Home `عروض مميزة لك` section to better match the approved
Home reference.

- Replaced the full-width featured deal list on Home with a horizontal carousel
  of compact offer cards.
- Added a Home-specific compact offer card so Deals List and Store Details can
  continue using the wider card style.
- Compact cards keep the image-led layout, red discount badge, favorite heart,
  title, store name, discount info, expiry, and area.
- Card width now allows multiple offers to be visible or partially visible on
  the mobile-width Home screen.
- Tapping a compact card still opens the existing Deal Details bottom sheet.
- No header, category, banner, chip, bottom navigation, backend, API, auth, or
  database changes were made.

## Home Featured Card Size Refinement

Refined only the Home featured deal cards after Sprint 1.0D.

- Reduced compact card width from `186` to `166`.
- Reduced carousel height from `284` to `258`.
- Shortened the card image area from `112` to `96`.
- Tightened card padding, text spacing, badge sizing, icon sizing, and metadata
  rows while keeping discount, favorite, title, store, discount label, expiry,
  and area visible.
- Deals List and Store Details card styles were not changed.

## Sprint 1.0E Dimension Alignment

Aligned Home featured deal card and Deal Details bottom-sheet dimensions more
closely with the approved reference.

- Reduced Home featured carousel height from `258` to `226`.
- Kept Home card width compact at `166`, allowing two cards plus a clean preview
  on the mobile-width canvas.
- Reduced Home card image height from `96` to `84`.
- Removed the second Home card metadata row so cards show only one compact
  expiry row.
- Tightened Home card padding, badge height, text line height, and visual
  spacing while keeping the image-led hierarchy.
- Reduced Deal Details bottom-sheet initial height from `0.78` to `0.74`.
- Reduced Deal Details hero image height from `188` to `170` and tightened
  vertical gaps around the title, metadata, note, and buttons.
- No header, category, banner, chip, bottom navigation, backend, API, auth, or
  database changes were made.

## Home Featured Carousel RTL Alignment Fix

Fixed the Home `عروض مميزة لك` carousel clipping without changing the accepted
compact card dimensions.

- Kept Home deal cards at `166` width and `226` carousel height.
- Constrained the carousel viewport to exactly two cards plus the item gap.
- Aligned the carousel to the RTL start side so the first two cards appear
  cleanly from the right.
- Removed the large left-side clipped preview that was cutting through card
  content.
- Tapping a card still opens the existing Deal Details bottom sheet.

## Sprint 1.1 User App Missing Screens and States

Completed the missing static/mock User App screens and state flows while keeping
the approved Home visual direction, Arabic RTL setup, final bottom navigation,
and Affario product spelling unchanged.

- Replaced placeholder tabs with mock-ready screens for Deals List, Stores List,
  Search, Favorites, and Menu.
- Added static Request Store, Login, OTP, and Location / Area Selection flows.
- Added reusable filter pills and expanded `EmptyState` with optional CTA
  support for logged-out, no-results, and request-store states.
- Added the Deal Details report issue bottom sheet with mock issue reasons,
  optional notes, and a local success state.
- Wired navigation so Home search opens Search, area selection opens Location,
  Favorites and Menu can open Login, Login opens OTP, empty states can open
  Request Store, store cards open Store Details, and deal cards open the Deal
  Details bottom sheet.
- Kept all data local and mock-only. No backend, API, auth provider, database,
  migrations, or storage integration was added.

## Sprint 1.1 Verification Scope

- `flutter pub get` should be run from `apps/user_app`.
- `flutter analyze` should pass without blocking compile errors.
- `flutter run -d chrome` should launch the mock app in Chrome.

## Sprint 1.1 Screenshot Review Setup

- Created screenshot review folder:
  `qa/screenshots/sprint_1_1/`.
- Created checklist file:
  `qa/screenshots/sprint_1_1/SCREENSHOT_CHECKLIST.md`.
- The checklist lists the required Sprint 1.1 screenshots and Windows manual
  capture instructions using `Win + Shift + S`.
- Screenshots were not captured in this step.
- Automated screenshot capture is not configured yet; no complex screenshot
  automation was added.

## Sprint 1.2 Social Sharing, Growth Hooks, and UX Gap Fixes

Added mock-only growth and sharing UI without changing the approved Home shell,
bottom navigation order, Arabic RTL setup, or Affario product spelling.

- Added a reusable mock share options bottom sheet.
- Added Share Deal from the Deal Details bottom sheet with WhatsApp, Facebook,
  Messenger, and copy-link options.
- Added Share Store from Store Details and Stores List cards.
- Added Share Affario from the Menu screen.
- Added mock deal and store IDs for share links:
  `https://affario.ly/deals/{dealId}` and
  `https://affario.ly/stores/{storeId}`.
- Improved Stores List cards with logo placeholder, store details, active deal
  count, follow button, share action, and clear open-details affordance.
- Improved Favorites logged-out value proposition with benefit cards, login CTA,
  and browse-deals CTA.
- Improved Request Store copy and success state, including duplicate-demand
  priority messaging.
- Improved no-deals, no-stores, and no-search-results empty states.
- Added Deal Details reminder helper text and mock reminder snackbar.

## Sprint 1.2 Still Mock or Future Work

- All sharing actions are mock/static only.
- Copy link uses local clipboard behavior only.
- Native sharing plugins for WhatsApp, Facebook, Messenger, and OS share sheets
  remain future work.
- Store follow, saved deals, reminders, request-store persistence, duplicate
  request counting, and share analytics remain backend/API future work.
- No backend, API, database, auth provider, migrations, or storage integration
  was added.

## Sprint 1.3 Conversion Actions and Final User App UX Gaps

Closed the remaining high-impact mock UX gaps before Merchant Panel work, while
keeping the approved Home shell, Arabic RTL setup, Affario spelling, and final
bottom navigation unchanged.

- Verified Deal sharing is reachable from Deal Details and uses the mock Share
  Deal sheet with WhatsApp, Facebook, Messenger, and copy-link options.
- Verified Store sharing is reachable from Store Details and Stores List cards.
- Added visible Deal Details conversion actions for WhatsApp, Call, Location,
  Share, and Save.
- Added visible Store Details conversion actions for Follow, WhatsApp, Call,
  Location, Share, and Branches/Location.
- Added mock snackbars for WhatsApp, Call, Location, Save, Add to List, and
  reminder actions.
- Improved Store List card wording with clear `تابع`, `مشاركة`, and `فتح`
  labels plus a small Arabic active-deals count helper.
- Removed the visible Favorites debug login toggle so Favorites reads like
  production-facing mock UI.
- Replaced the Store Details technical location placeholder with:
  `موقع المتجر غير مكتمل حالياً`.
- Confirmed the Request Store success state includes priority messaging and the
  two actions: `العودة للرئيسية` and `اقتراح متجر آخر`.
- Confirmed Share Store text uses category before area:
  `شوف عروض [store name] على Affario` and `[category] - [area]`.

## Sprint 1.3 Still Mock or Future Work

- All conversion actions remain mock/static only.
- WhatsApp, phone calls, maps/directions, native sharing, saved deals, store
  follows, reminders, and persistence remain future work.
- No backend, API, auth provider, database, migrations, or storage integration
  was added.

## Sprint 1.3B Final User App Shell Cleanup

Completed the final cleanup pass for the Affario User App UI Shell v1 before
moving to Merchant Panel work.

- User App UI Shell v1 is now complete.
- Cleaned Stores List empty-state behavior so the no-stores state only appears
  when the visible store list is empty.
- Cleaned Deals List empty-state behavior so the no-deals state only appears
  when the visible deal list is empty.
- Cleaned Search no-results behavior so the no-results state does not appear in
  the default pre-search view or below existing mock results.
- Verified conversion action mock feedback for deal WhatsApp, call, location,
  save, store follow, store WhatsApp, store call, store location, and copy-link
  actions for deal, store, and app sharing.
- No backend, API, auth provider, database, migrations, or storage integration
  was added.

## Sprint 2.0 Merchant Web Panel Shell

Created the initial Affario Merchant Web Panel shell under
`apps/merchant_panel` using Next.js / React with Arabic RTL UI and mock/static
data only.

- Added mock merchant login at `/` and `/login`.
- Added reusable merchant layout with responsive navigation.
- Added dashboard at `/dashboard` with store status, summary cards, seasonal
  suggestion, quick actions, and recent deals.
- Added deals list at `/deals` with status tabs, mock deal statuses, metrics,
  branch labels, and actions.
- Added Add Offer Wizard at `/deals/new` with four steps:
  offer type, image/details, branches/duration, and review/send.
- Added mock image upload with local browser preview and image guidance.
- Added offer templates, branch selection, quality checklist, and user-app-style
  offer preview before submit.
- Added deal status details at `/deals/status` with timeline, admin note, and
  mock actions.
- Added merchant analytics at `/analytics` with filters, metric cards, top
  deals, and insight card.
- Added store profile at `/store-profile` with profile preview, logo/cover mock
  upload controls, store fields, branches, and save action.
- Kept Merchant Panel separate from Super Admin and did not modify the Flutter
  User App.

## Sprint 2.0 Still Mock or Future Work

- No real merchant auth was implemented.
- No backend, API, database, migrations, or persistence was added.
- No real image upload or S3-compatible storage integration was added.
- All store data, deals, metrics, statuses, branches, submissions, and upload
  previews are mock/static.
- Future image flow remains: frontend requests a pre-signed upload URL, uploads
  image to S3-compatible storage, and backend saves `image_url` with Deal.

## Sprint 2.1 Merchant Panel UX Polish

Polished the Merchant Web Panel for clearer Arabic merchant use before moving
to Super Admin work.

- Arabic cleanup completed for visible merchant UI labels.
- Dashboard now includes actionable alerts under `ما الذي يحتاج انتباهك؟`.
- Offer template cards now include merchant-friendly examples.
- Image upload mock UX improved with clearer wording, a preview area, image
  change/remove controls, and shorter image guidance.
- Add Offer review step improved with `قائمة جودة العرض`, clearer helper text,
  and a more user-app-like offer preview.
- Rejected deals now show `سبب الرفض: الصورة غير واضحة`, the required action,
  and `تعديل وإعادة الإرسال`.
- Store Profile was reorganized into sections for preview, images, basic data,
  contact data, working hours, and branches.
- Branch rows now show branch name, area, address, and edit action.
- Analytics wording improved with `ملاحظة ذكية` and Arabic helper text for key
  metrics.
- Responsive polish added for stacked cards, action rows, branches, and wizard
  controls on smaller screens.
- Flutter User App and Admin Panel were not modified.

## Sprint 2.1 Still Mock or Future Work

- All data remains mock/static.
- No backend, API, database, auth, migrations, persistence, or real image upload
  integration was added.

## Sprint 3.0 Super Admin Panel Shell

Created the initial Affario Super Admin Panel shell under `apps/admin_panel`
using Next.js / React with Arabic RTL UI and mock/static data only.

- Added admin login mock at `/` and `/login`.
- Added reusable admin layout with navigation and visible mock role selector.
- Added mock roles and permissions concept for Super Admin, Operations Manager,
  Content Reviewer, Sales Agent, Support Agent, Marketing Manager, and
  Analyst / Viewer.
- Added dashboard at `/dashboard` with summary cards, operational alerts, quick
  actions, top lists, and workflow scenario notes.
- Added admin users and permissions screen at `/admin-users`.
- Added stores management at `/stores`.
- Added deal review queue and review detail panel at `/deal-reviews`.
- Added store requests workflow at `/store-requests`.
- Added reports management at `/reports`.
- Added taxonomy and area fallback configuration at `/taxonomy`.
- Added seasons and hidden campaign management at `/seasons`.
- Added banners and featured placements at `/placements`.
- Added audit log at `/audit-log`.
- Added admin analytics at `/analytics`.
- Kept Super Admin separate from Merchant Panel and did not modify the Flutter
  User App or Merchant Panel.

## Sprint 3.0 Still Mock or Future Work

- All data is mock/static.
- No real auth was implemented.
- No backend, API, database, migrations, persistence, or real RBAC enforcement
  was added.

## Recommended Next Sprint

Sprint 3.1 - Admin Panel Workflow Polish and Permission UX.

## Sprint 3.1 Admin Panel Workflow Polish

Polished the Affario Super Admin Panel into a more practical mock operations
control center while keeping all data static and local.

- Admin Arabic cleanup completed for visible UI labels.
- Roles now appear in Arabic across the header selector, admin users, and the
  permissions matrix.
- Compact layout and density pass completed for cards, table-like rows, action
  groups, and forms.
- Controlled inputs added with dropdowns, chips, date inputs, and multi-select
  style controls to reduce spelling errors.
- Role and permission UX improved with a mock role selector, explanatory helper
  text, and role-change feedback.
- Deal review workflow improved with clear review sections, rejection reason
  chips, decision actions, and mock note-to-merchant feedback.
- Store Requests workflow now reads as a sales pipeline with status, priority,
  assignee, last note, and follow-up actions.
- Reports workflow improved with controlled report type/status/date filters and
  clear support actions.
- Hidden campaigns are separated from visible seasonal, weekend, and sponsored
  campaigns, with internal triggers clearly labeled as internal only.
- Area fallback configuration added with neighboring-area multi-select style
  UI.
- Audit log improved with Arabic filters, compact rows, role labels, operation
  types, and filter chips.
- Admin analytics density and operational wording improved.

## Sprint 3.1 Merchant Panel Light Cleanup

Applied only light Merchant Panel input-control improvements, without changing
its workflows.

- Add Offer Wizard category and discount type fields now use dropdowns.
- Store Profile category, city, and area fields now use dropdowns.
- Free text remains for custom merchant content such as title, description,
  terms, address, notes, and contact fields.

## Sprint 3.1 Still Mock or Future Work

- No backend, API, database, migrations, persistence, real auth, or real RBAC
  enforcement was added.
- No real image upload or S3-compatible storage integration was added.
- Flutter User App was not modified.

## Sprint 3.1B Compact Operations Layout

Fixed excessive whitespace in the Admin Panel operational screens while keeping
the same mock/static behavior.

- Store Requests was converted to compact pipeline cards.
- Store Requests filters were tightened into a compact filter panel.
- Store Request actions were changed to smaller grouped buttons instead of
  large stretched action areas.
- Added a compact detail area for request data, requested users, sales notes,
  and follow-up history.
- Reports layout was made denser with compact report cards and grouped actions.
- Deal Review layout was made denser with compact review cards, small image
  placeholders, metadata badges, and grouped review actions.
- Oversized buttons and large empty gaps were reduced on the operational
  screens.
- No backend, API, database, migrations, persistence, auth, or RBAC enforcement
  was added.
- Flutter User App and Merchant Panel were not modified.

## Recommended Next Sprint

To be confirmed after Sprint 3.1 QA.

## Sprint 4.0A-SEC Security, Validation, and Error Handling Freeze

Completed the documentation freeze for Affario MVP security and backend API
planning before implementation work begins.

- Created `docs/04_Data_API/SECURITY_REQUIREMENTS.md`.
- Created `docs/04_Data_API/VALIDATION_RULES.md`.
- Created `docs/04_Data_API/ERROR_HANDLING.md`.
- Created `docs/04_Data_API/AUDIT_LOG_REQUIREMENTS.md`.
- Created `docs/04_Data_API/ABUSE_PROTECTION.md`.
- Created `docs/04_Data_API/API_REQUIREMENTS.md` with auth, permission,
  ownership, validation, and audit notes by API module.
- Updated `docs/04_Data_API/DATA_MODEL_DRAFT.md` with roles, permissions,
  role permissions, admin users, merchant ownership, audit logs, status enums,
  image metadata, and ownership fields.
- Updated `backend/README.md` with planned NestJS modules and security
  implementation notes.

## Sprint 4.0A-SEC Guardrails

- No UI files were modified.
- No backend implementation code was added.
- No database migrations were created.
- No real authentication code was added.

## Recommended Next Sprint

Sprint 4.0A - Data Model and API Freeze, or Sprint 4.0B - Backend NestJS
Skeleton and Database Setup after review.

## Sprint 4.0A-SEC-B Security Documents Final Hardening

Completed the final security hardening pass for the Affario MVP documentation
before Data Model and API Freeze.

- Security hardening completed across the accepted baseline documents.
- Session/token policy added, including short access token expiry, controlled
  refresh/session expiry, logout invalidation, suspended account session
  invalidation, and stricter admin sessions.
- Password policy added for merchant/admin accounts, including bcrypt or argon2
  hashing, MVP minimum length, and no account-existence leakage.
- Environment and secrets rules added, including no secrets in Git, env vars,
  separate environment secrets, server-only JWT/storage credentials, and
  restricted production CORS.
- Field visibility rules added for admin notes, sales notes, audit logs, user
  personal data, merchant analytics, and hidden campaign triggers.
- Object-level authorization examples added for merchants, Sales Agent, Content
  Reviewer, Support Agent, Marketing Manager, and Analyst roles.
- Error handling refined with 401 vs 403 distinction, conflict examples,
  requestId generation for every request, and Arabic user-facing messages.
- Validation rules hardened with placeholder text length limits, status
  transition validation, and controlled values from database tables or enums.
- Audit log rules hardened with append-only behavior, no UI edits, retention
  policy to define later, failed sensitive authorization logging, and request_id
  correlation.
- Abuse protection notes hardened with account lockout, stricter anonymous
  reporting limits, future upload scanning, and future anomaly alerts.

## Recommended Next Sprint

Sprint 4.0A - Data Model and API Freeze.

## Sprint 4.0A Data Model and API Freeze

Completed the Affario backend/database documentation freeze before
implementation.

- Data model freeze completed in `docs/04_Data_API/DATA_MODEL_DRAFT.md`.
- SQL schema draft created at `database/schema_draft.sql`.
- API requirements updated in `docs/04_Data_API/API_REQUIREMENTS.md`.
- Status enums documented for deals, stores, store requests, reports,
  campaigns, placements, admin users, merchant users, branches, and taxonomy.
- Status transition rules documented for deals, stores, store requests, reports,
  campaigns, and placements.
- Roles and permissions included with the MVP permission matrix.
- Image upload flow documented with S3-compatible pre-signed URL approach,
  metadata recording, safe image URLs, JPG/PNG/WEBP restrictions, 5MB planned
  limit, no SVG, and future malware scanning.
- Analytics events documented for User App, Merchant Panel, and Admin Panel.
- Backend README updated with NestJS, PostgreSQL, REST-first direction, planned
  modules, and security implementation plan.

## Sprint 4.0A Guardrails

- No User App UI files were modified.
- No Merchant Panel UI files were modified.
- No Admin Panel UI files were modified.
- No backend implementation code was added.
- No real migrations were created.
- No backend dependencies were installed.

## Recommended Next Sprint

Sprint 4.0B - Backend NestJS Skeleton and Database Setup.

## Sprint 4.0B Post-Verification Patch

Executed the post-Sprint 4.0B backend/database verification pass and applied
small setup fixes required by the checklist.

- Confirmed `npm install` succeeds in `backend`.
- Added `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `PORT`, `DATABASE_URL`, and
  `PRISMA_CONNECT_ON_START` to backend environment setup.
- Created `backend/.env` with safe local placeholders and database name
  `affario_db`.
- Added Swagger setup at `/api/docs`.
- Added Prisma schema, Prisma service/module, and seed command foundation.
- Pinned Prisma to the 6.x line after Prisma 7 rejected the conventional
  `DATABASE_URL` schema format.
- Added Auth, Categories, Offers, Merchants, Store Suggestions, Admin Audit
  Logs, Audit Logs, and Abuse Protection skeleton modules/controllers/services.
- Added endpoint smoke tests, guard tests, validation tests, and category read
  tests.
- Confirmed OpenAPI includes the requested smoke endpoint paths.

Verification results:

- `npx prisma generate` passed.
- `npx prisma migrate dev` failed because PostgreSQL is not reachable at
  `localhost:5432`.
- `npx prisma db seed` failed because PostgreSQL is not reachable at
  `localhost:5432`.
- `npm run build` passed.
- `npm run lint` passed.
- `npm test` passed.
- `npm run test:e2e` passed.
- `npm run start:dev` started successfully on port `3000`.
- `GET /health` returned `200`.
- `GET /api/docs` returned `200`.

Known blocker:

- PostgreSQL client tools are not available on PATH and TCP connection to
  `localhost:5432` failed, so the local database `affario_db` could not be
  created or migrated in this environment.

Guardrails:

- No User App source files were modified.
- No Merchant Panel source files were modified.
- No Admin Panel source files were modified.
- Smoke endpoints are skeleton registrations only; real domain behavior remains
  future sprint work.

## Sprint 4.0B Backend NestJS Skeleton and Database Setup

Started the Affario backend implementation phase while staying scoped to
backend, database, and root implementation notes.

- Added a NestJS backend skeleton under `backend`.
- Added backend package, TypeScript, Jest, Nest CLI, and lint configuration.
- Added global validation, request ID middleware, and a standard safe exception
  filter aligned with the frozen error-handling requirements.
- Added a health endpoint at `GET /health`.
- Added a PostgreSQL pool service foundation.
- Added auth, permissions, ownership, and audit metadata placeholders for later
  implementation sprints.
- Added `database/migrations/0001_initial_schema.sql` from the approved schema
  draft with `pgcrypto` UUID defaults and the deferred user taxonomy foreign
  keys.
- Added `database/seeds/0001_core_seed.sql` for MVP roles, permissions,
  baseline role-permission assignments, categories, cities, areas, and deal
  templates.
- Updated `backend/README.md` and `database/README.md` with Sprint 4.0B setup
  notes and commands.

Verification:

- `npm install --cache .npm-cache` completed in `backend`.
- `npm run build` passed.
- `npm test` passed.

Known follow-up:

- `npm install` reported dependency audit findings in the generated dependency
  tree. Do not run automatic breaking upgrades until the backend dependency
  versions are reviewed deliberately.

## Sprint 4.0B Guardrails

- No User App source files were modified.
- No Merchant Panel source files were modified.
- No Admin Panel source files were modified.
- No domain endpoints beyond `GET /health` were implemented.
- No real admin, merchant, or user authentication logic was implemented yet.

## Sprint 4.0A-PATCH Data Model and SQL Consistency Fixes

Applied a small documentation/schema consistency patch before backend
implementation.

- MediaAsset model added for generic uploaded media metadata.
- Store logo, store cover, placement image, and deal image relationships were
  clarified against `media_assets`.
- User `city_id` and `area_id` FK note added to the SQL draft for the real
  migration phase.
- Deal discount fields improved with controlled `discount_type`, numeric
  `discount_value`, optional `display_discount_label`, and price comparison
  check.
- Campaign target join tables added:
  `campaign_target_categories` and `campaign_target_areas`.
- Audit `request_id` strengthened in SQL draft and documented for sensitive API
  mutations.
- Store request duplicate behavior clarified: backend creates submissions and
  increments/derives `request_count`; users cannot set it directly.
- Read-only/read-limited permission behavior clarified for endpoint/service
  enforcement.

## Recommended Next Sprint

Sprint 4.0B - Backend NestJS Skeleton and Database Setup.
