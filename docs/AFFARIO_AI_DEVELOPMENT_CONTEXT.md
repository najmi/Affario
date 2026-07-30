# Affario AI Development Context

## Purpose

This document preserves Affario development reasoning, historical decisions,
regression lessons, owner working rules, AI/Codex methodology, deferred work,
and project context that may not be recoverable from Git history or source code alone.

Future AI agents and developers must read this document together with:

- `docs/AFFARIO_CURRENT_WORKING_CONTEXT.md`
- `docs/AFFARIO_UX_BEHAVIOR_CONTRACT.md`
- `docs/AFFARIO_REGRESSION_MATRIX.md`
- `docs/AFFARIO_STAGING_MANIFEST_2026-07.md`

Repository source code and Git truth are authoritative for current implementation.

This document is authoritative for historical reasoning, regression lessons,
rejected approaches, development methodology, and owner working preferences.

## 1. Current Verified Baseline

- Branch: `sprint-7.28-full-platform-release-readiness`
- HEAD: `d7d70a4` — `fix(pre-staging): reconcile category taxonomy and ordering`
- Previous stable tag: `affario-stable-release-readiness-2026-07` → `b77d088`
- Current phase: Pre-Staging
- Staging: not started
- Production: not started

The working tree was clean at recovery. The taxonomy/order fix is complete at
the current HEAD; it is not a pending change.

## 2. Project Purpose and Architecture

Affario is an Arabic RTL, Libya-focused, Tripoli-first offer-discovery product.
It is not an e-commerce checkout platform. The monorepo contains a Flutter User
App, Next.js Merchant and Admin Panels, a NestJS REST backend, Prisma/PostgreSQL,
public and role-aware APIs, and local-only Showcase tooling.

## 3. Current Product Truth

Guest users can browse Home, Offers, Stores, and Search. Login is required only
for protected actions such as favorites. Public browsing supports city/area
selection, filters, facets, pagination, details, sharing, Suggest Store, and
Arabic normalization/alias search. Merchant owners manage store data, branches,
draft/rejected offers, review submission, and media; merchant staff is read-only
for owner-only mutations. The Admin Panel supports local review operations.

## 4. Core Product / UX Principles

- Guest-first browsing and Arabic RTL are core requirements.
- Primary navigation is the mounted `AppShell` / `IndexedStack` contract.
- Backend owns canonical taxonomy ordering, facets, and authoritative totals.
- Flutter visual metadata maps presentation; it must not redefine business order.
- Facet counts never determine category order, and loaded client pages never
  determine global totals.
- City/area selection is a filter, not proximity. Do not claim “near me” without
  reliable permission, location, and distance calculation.
- Do not invent follower, popularity, urgency, or personalization metrics.
- Do not convert fixed-value and percentage discounts into a fake common percent.
- Device-local day filters must use explicit UTC boundaries.
- `PaginationState` remains the active list-state authority. Filter changes reset
  pagination; empty-state recovery must preserve unrelated active filters.
- Search must be truthful about product evidence: a relevant store is not proof
  that the queried product has a discount.

## 5. Major Development Decisions and Rationale

Public discovery is deliberately usable before authentication to reduce friction.
Location is persisted so the same selected city/area reaches Home, Offers, Stores,
and Search, but it is not represented as physical proximity. Backend-authoritative
taxonomy and totals prevent visual arrays, facet counts, or paginated client data
from silently changing business meaning.

## 6. Important Historical Regressions

- Do not push a duplicate primary Offers screen with `Navigator.push`; hand off
  to the mounted AppShell tab so tab/list state is preserved.
- Do not remove apparently unused state before tracing callbacks and fallbacks.
- Do not derive facets or totals from loaded pages.
- Do not infer taxonomy semantics from store/deal names.
- Do not let visual arrays redefine canonical taxonomy ordering.
- Protect Arabic UTF-8 text from mojibake.
- Do not broadly stage files merely to overcome line-ending noise.
- Distinguish analyzer errors/warnings from accepted info-level deprecations.

## 7. Rejected Approaches and Why

Rejected approaches include false proximity, follower sorting without a follower
metric, fake discount normalization, category ordering by facet count, and broad
destructive database cleanup. Related-store relevance must never be presented as
a confirmed product deal. Broad Git reset/restore/clean operations and unrelated
formatting changes are also rejected without explicit owner authorization.

## 8. Backend / Database Decisions

Prisma/PostgreSQL is the data layer. Public publishing rules exclude non-public
offers. Audit events, OTP controls, role guards, and ownership checks are backend
responsibilities. The current release adds no schema or migration.

The taxonomy reconciliation tool accepts historical local `affario_db` only when
the host is exactly a loopback host (`localhost`, `127.0.0.1`, or `::1`). Apply
mode remains explicitly confirmed and must not be used casually.

## 9. User App Decisions

The User App is RTL-first, preserves mounted primary tab state, uses truthful
filters and backend totals, and has loading, retry, empty, filtered-empty,
load-more, and exhausted-list states. Banner rendering is currently `AspectRatio`
3:1 with `BoxFit.contain`; historical compression concerns are not a current
confirmed blocker.

## 10. Merchant Panel Decisions

Merchant owner and staff behavior is intentionally distinct. Branch removal is
non-destructive deactivate/reactivate behavior. Current source confirms store
logo upload/change, store cover upload/change, and offer-image upload are already
implemented. Backend media records uploader ownership and only allows a merchant
to link that merchant’s uploaded media; store-media changes require a merchant
owner.

## 11. Search / Location / Taxonomy Decisions

Canonical taxonomy currently includes:

| Category | ID | Slug | Arabic | Order |
| --- | --- | --- | --- | --- |
| Cafe | `00000000-0000-4000-8002-000000000001` | `cafes` | مقاهي | 1 |
| Restaurant | `00000000-0000-4000-8002-000000000005` | `restaurants` | مطاعم | 2 |

`مطاعم ومقاهي` / `restaurants-cafes` is a historical taxonomy defect, not a
canonical primary category. The duplicate legacy seed contract was removed.

Search forwards persisted selected `cityId` and `areaId` to both Offers and
Stores APIs. The Search UI does not yet clearly display that active location;
pre-search suggestions are static/global; and its empty state is not sufficiently
location-explicit. This is an open UX item, not a completed fix.

## 12. Pagination / Facets / Filtering Rules

Backend pagination totals and facets are authoritative. Category consumers retain
the backend’s canonical relative order, including context-specific subsets.
Changing filters resets pagination; a failed next page leaves already loaded
content visible. Location, active filters, and list context must be preserved.

## 13. E2E Isolation and Database Safety

E2E must never use `affario_db`. It requires an explicitly isolated database
such as `affario_e2e`, deterministic fixture ownership, preflight cleanup, final
cleanup, OTP/rate-limit isolation, and zero counted residue. Cleanup is exact-ID
and request-ID-prefix based; broad cleanup is prohibited.

## 14. Showcase / Media Safety

Showcase is local-only and requires an explicit process opt-in plus a disposable
database whose name contains `_showcase` or `_demo`. Production-like hosts,
database names, and environments are rejected. Records and media use deterministic
ownership IDs; removal defaults to dry run and confirmed removal targets only
Showcase-owned data. The disposable database lifecycle has not been executed.
Runtime Showcase media is local; design provenance is historical evidence, not
authorization for future downloads or production use.

## 15. Git / Release / Staging Methodology

Inspect Git truth before editing. Preserve the working tree and never discard
unrelated work. Do not stage, commit, push, tag, merge, rebase, reset, restore,
checkout, switch, stash, or clean without owner authorization. Staging requires
environment/configuration review, final artifacts, manual sign-off, and an owner
decision on the stable reference. Staging and production have not started.

## 16. AI / Codex Working Rules

Use the smallest safe scope, avoid architecture redesign during focused fixes,
and add regression coverage near the root cause. Run focused verification before
broader checks. Report changed files and distinguish confirmed fact, inference,
and unresolved question. Do not claim PASS without evidence. Do not change
schema, migrations, dependencies, lockfiles, or encoding broadly without approval.

## 17. Known Technical Debt

Recorded format debt remains separate from feature changes. Showcase lifecycle
validation on a disposable database, pilot device/browser sign-off, production
media storage/CDN, and a full-platform security audit are not complete.

## 18. Deferred Product Work

Smart Product Search is deferred. Its desired hierarchy is:

1. direct offer evidence;
2. normalization and aliases;
3. explicit category-wide or store-wide discount evidence;
4. related stores shown separately; and
5. location-aware empty-state recovery.

Related stores must never be represented as proof of a product discount. Real
proximity, richer no-results recovery, production media infrastructure, and
personalization backed by real data also remain deferred.

## 19. Current Manual-QA Status

Historical manual QA passed Cafe/Restaurant separation, category ordering across
Home/Offers/Stores, and Merchant Panel owner/staff flows. Required staging device
and browser sign-off remains outstanding. Showcase lifecycle is not PASS without
evidence from a disposable database.

## 20. Current Open Items

The active UX issue is Search location context: visibly show the selected city/
area and make empty-state recovery location-explicit. The larger Smart Product
Search evidence hierarchy is a separate deferred decision.

## 21. Exact Continuation Point

The project is in Pre-Staging manual-QA classification after `d7d70a4`. The
taxonomy/order fix is complete. The next owner decision is whether the bounded
Search location-context UX fix is required before Staging or deferred to Pilot/RC.

## 22. Recommended Next Steps

If approved, make only the focused Search location-context change, with focused
Flutter coverage and manual Offers/Stores search verification for a selected city
and area. Then re-evaluate staging entry conditions; do not restart completed
sprints or broaden the change into Smart Product Search.
