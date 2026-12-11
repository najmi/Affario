# Affario Implementation Roadmap

## Phase 0 — Repository & Architecture Setup
- Confirm monorepo structure.
- Define environment files.
- Create backend, user app, merchant panel, and admin panel skeletons.
- Add linting, formatting, and test structure.

## Phase 1 — Backend & Data Foundation
- Implement core entities: User, Store, Branch, Deal, Category, Area, Banner, Campaign, Favorite, Follow, StoreRequest, DealReport, AnalyticsEvent.
- Add migrations and seed data.
- Implement auth foundation.
- Implement admin and merchant roles.

## Phase 2 — User App Core
- Navigation: القائمة، المفضلة، الرئيسية، المتاجر، العروض.
- Location/area selection.
- Home with approved visual direction.
- Deals list, store list, search, favorites, menu.
- Deal details and store details based on approved references.

## Phase 3 — Smart Discovery Layer
- Daily intent prompts.
- Smart search suggestions.
- Area fallback.
- Badges: جديد، مميز، ينتهي قريباً، قريب منك.
- Seasonal and hidden timing campaign display logic.

## Phase 4 — Growth & Trust
- Store Request flow.
- Deal Report flow.
- Save/follow login prompt.
- Shareable deal link structure.

## Phase 5 — Merchant Panel
- Login.
- Dashboard.
- Deals list.
- Add/edit deal with templates and quality checklist.
- Deal status lifecycle.
- Basic analytics.
- Store profile.

## Phase 6 — Super Admin Panel
- Dashboard.
- Stores management.
- Pending deals review.
- Store Requests.
- Campaign Calendar.
- Banners.
- Categories.
- Areas and area fallback management.
- Reports and analytics.

## Phase 7 — QA & UAT
- Functional tests.
- RTL checks.
- Empty states.
- Admin review flows.
- Store request conversion.
- Campaign timing.
