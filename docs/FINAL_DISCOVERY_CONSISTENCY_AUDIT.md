# Final Discovery Consistency Audit

## Scope

Read-only verification of public Offers and Stores facets against the same
selected-context API totals. The harness uses the running local public API and
does not write database records.

## Matrix

`backend/scripts/dev-qa/audit-discovery-consistency.mjs` bounds the matrix to
32 contexts: empty and representative search queries plus available local
city/area contexts. For each Offers and Stores response, every positive
category and area facet is selected again and checked against its authoritative
pagination total.

## Proven regression

The Offers screen previously left the inferred `قهوة` text constraint active
after a user explicitly selected a category. General Search correctly treated
the explicit category as overriding the inferred category intent. Offers now
uses that same request-builder contract.

## Run

Start the local backend, then from `backend` run:

```text
node scripts/dev-qa/audit-discovery-consistency.mjs
```

Any `CONTRADICTION` output is a release blocker: a positive displayed facet did
not yield a result when selected under the same request context.

## Remaining coverage

Nearby is deliberately excluded from this generic local audit because it needs
an explicit simulated coordinate and must not be combined with Area. Its
branch-resolution behavior remains covered by focused Nearby tests.
