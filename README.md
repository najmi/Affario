# Affario MVP

This repository is the monorepo for the Affario MVP: an Arabic RTL,
Libya-focused discount discovery product.

Affario is not an e-commerce checkout app. The MVP focuses on public offer
discovery, merchant offer submission, admin review, and approved offer
publishing.

## Source of truth

Read these first before writing feature code:

1. `CODEX_START_HERE.md`
2. `docs/00_Project_Index/AFFARIO_DOCUMENT_MAP.md`
3. `docs/05_Development_Codex/CODEX_HANDOFF_PLAN.md`
4. `docs/03_UX_UI/APPROVED_UI_REFERENCE.md`

## Current handover docs

Use these documents for the current interim handover state:

- `docs/HANDOVER_INTERIM_STATUS.md`
- `operations/LOCAL_RUNBOOK.md`
- `operations/TEST_ACCOUNTS.md`
- `docs/OFFER_LIFECYCLE.md`
- `docs/USER_APP_PUBLIC_BROWSING.md`
- `docs/MERCHANT_PANEL_STATUS.md`
- `docs/ADMIN_PANEL_STATUS.md`
- `qa/MVP_SMOKE_TEST_CHECKLIST.md`
- `qa/IPHONE_UIUX_COMPATIBILITY_CHECKLIST.md`

## Approved UI references

The approved visual direction already exists for:

- Home screen
- Store Details screen
- Deal Details bottom sheet

Do not redesign these screens from scratch. Future UI work should extend the
approved references with required states and variants.

## Monorepo layout

- `apps/user_app` - Flutter User App for public Arabic RTL offer discovery.
- `apps/merchant_panel` - Next.js Merchant Panel for store and offer operations.
- `apps/admin_panel` - Super admin web panel workspace.
- `backend` - NestJS REST API workspace, Prisma data access, and guarded Showcase tooling.
- `database` - Database schema, migrations, seed data, and diagrams.
- `api` - OpenAPI drafts and request examples.
- `docs` - Product, UX, data, API, QA, operations, release-readiness, and staging docs.
- `design` - Approved UI references, wireframes, assets, and components.
- `qa` - Manual QA, UAT, screenshots, and bug report workspace.
- `operations` - Content operations, merchant onboarding, and support material.
- `prompts` - Codex, design, and QA prompts.
- `scripts` - Utility scripts for local development and maintenance.
- `infrastructure` - Deployment, environment, and CI/CD planning material.

## Local development status

Local development is working for the accepted MVP flows documented in
`docs/HANDOVER_INTERIM_STATUS.md`. Production/staging deployment is still
pending.

## Tests

Use `qa/MVP_SMOKE_TEST_CHECKLIST.md` for current smoke verification. Physical
iPhone testing is pending; use `qa/IPHONE_UIUX_COMPATIBILITY_CHECKLIST.md` for
future iPhone QA.
