# Codex Start Here — Affario MVP

## Mission
Build the Affario MVP professionally using the documents in this repository as the source of truth.

## Development order
1. Backend foundation and database schema.
2. User app core screens and navigation.
3. User app offer discovery flows.
4. Store request and reporting flows.
5. Merchant web panel.
6. Super admin panel.
7. Campaign, banner, analytics, and QA hardening.

## Do not change these product decisions without approval
- Arabic RTL is the primary UI direction.
- Users can browse without registration.
- Login is requested only for save, follow, notifications, and favorites.
- No payments, cashback, QR coupon redemption, POS integration, or loyalty points in MVP.
- Merchant panel is a web panel accessed through `القائمة → للتجار`.
- Merchant panel and admin panel are separate experiences.
- Store requests must be stored in DB as `StoreRequest`, not sent only as messages.
- Hidden timing campaigns must not expose titles such as “بداية الشهر” or “نزول المرتب” to users.
- Approved UI screens: Home, Store Details, Deal Details.

## First implementation task
Create a clean project skeleton that can support:
- User mobile app
- Merchant web panel
- Admin web panel
- Backend REST API
- Database migrations
- Seed data
- Environment configuration
- Tests

## Required output after each coding step
- Summary of changed files.
- How to run locally.
- What tests were added or updated.
- Any unresolved assumptions.
