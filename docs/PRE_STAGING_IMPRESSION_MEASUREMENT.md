# Pre-staging offer impression measurement

Approved scope: collect offer card exposure and display it to Admin only.
Merchant performance fields and UI remain unchanged. No migration or dependency
is added. Existing AnalyticsEvent rows store OFFER_IMPRESSION with dealId,
server-derived storeId and server timestamp.

## Meaning and coverage

An impression is a best-effort qualified exposure, not proof of reading, a
unique person, a visit or a sale. At least 50% of the card must be visible over
one second (five 250 ms samples). Scrolling, clipping, inactive IndexedStack
tabs, offstage content, covered routes and background lifecycle states suppress
qualification. Geometry sampling is approximate; it cannot prove attention or
detect every brief occlusion between samples.

Home main and carousel cards, reusable HomeDealCard and DealCard are wired.
DealCard covers Offers, Search, store offer lists and favorites. Known inactive
cards are excluded. Public list responses omit status, so the server validates
that the offer is still publicly eligible AND active before persisting.
The application installs OfferImpressionScope; isolated card previews do not
send telemetry. Repeated occurrences across surfaces share one in-memory set.

## Deduplication, privacy and cost

One send attempt per offer per app process, across rebuilds, scrolls and remounts.
After 1000 distinct offers, further attempts stop until restart; entries are not
evicted and recounted. Failed sends are swallowed and never retried. Counts can
therefore under-report; restart can count the same offer again. No persistent
identifier, device fingerprint, auth token, location, search query or user data
is included. An HTTP POST carries the offer id in the path and an empty object.

A shared sampler runs only while uncounted cards are mounted. The API uses the
existing public-offer validation path, which includes database work. A separate
240-request/15-minute/IP in-memory limiter caps impression traffic without
consuming the existing opens or directions quotas. This is a per-process guard,
not durable idempotency or protection from distributed abuse. Shared NAT can
under-count; multi-instance limits are not coordinated. For small isolated
staging this is bounded best-effort telemetry, not billing-grade measurement.

## Admin and merchant contract

Admin summary and store rows add offerImpressions, including stores with only
impressions. Existing Admin route roles (super_admin/admin) remain in force.
Merchant /performance retains exactly the three existing fields and excludes
OFFER_IMPRESSION from its database query. Merchant scope remains derived from
the authenticated merchant assignment.

Counts are cumulative received events. Impressions begin with this app release;
opens include earlier history and can repeat per details-screen instance.
No CTR is calculated: numerator and denominator have different time coverage
and deduplication semantics. A future ratio requires a shared observation window
and a compatible attribution contract, not division of the present totals.

## Verification and staging smoke test

Focused backend tests cover persistence, active/public eligibility, independent
rate limiting, Admin zero/impression-only totals and unchanged merchant fields.
Flutter tests cover duration, clipping, hidden tabs, route/lifecycle suppression,
deduplication, failure handling and payload minimization.

On isolated staging: expose an approved active card for over one second; check
one POST and one OFFER_IMPRESSION row with the correct store. Scroll away/back,
rebuild and revisit another surface: no second event during the same app run.
Keep a different offer offscreen, behind a dialog or in an inactive tab: no row.
Confirm Admin totals rise and Merchant response/UI stay unchanged. Restart the
app and repeat to verify the documented process boundary. Never infer reading
or sales from these counts. This smoke test needs a running staging environment
and is separate from automated tests; it must not be represented as completed
by unit-test success.

## Local verification result

- Backend focused engagement/impression tests: 13/13 PASS.
- Backend build: PASS.
- Admin production build: PASS (not deployed).
- Final Flutter full suite: 248/248 PASS, including 9 new impression tests.
- Flutter analysis of the new measurement widget, app scope and test: PASS.
- git diff --check and git diff --cached --check: no whitespace errors.
  Git reports line-ending conversion warnings only. No staged changes.
- Merchant sources, Prisma schema/migrations and dependency manifests/locks:
  unchanged. Protected archive and pre-existing dev-QA/docs changes untouched.
- Repository C:\Affario, branch sprint-7.28-full-platform-release-readiness;
  base HEAD remains 58983ad4d05688c335d730eb163c16eb6f78ee06. No commit or deploy.

For a later authorized staging rollout, publish the backend endpoint first,
then Admin and the instrumented app, and run the smoke test above. Device-level
visual QA and a live staging database smoke test have not been performed here.
