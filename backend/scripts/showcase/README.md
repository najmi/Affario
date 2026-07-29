# Affario Showcase workflow

This directory contains the canonical, local-only Showcase workflow. It is for
an isolated disposable PostgreSQL database only; production use is prohibited.
The `.mjs` scripts are the sole canonical implementation. Historical TypeScript
placeholders were removed and must not be recreated for this workflow.

## Ownership contract

All Showcase-owned database records use fixed UUIDs beginning
`00000000-0000-4000-9729-`. The sole Showcase merchant user has the fixed ID,
email `showcase-owner@invalid.example`, and phone `+000000000001`. Its four
merchant-store links, four stores, four branches, eight offers, eight deal
images, and sixteen media assets all use fixed IDs exported from
`showcase-data.mjs`. The fixture-only slug labels use the `showcase-` prefix.

The remover uses those exact IDs plus the fixed owner email and phone. It never
selects records by display name, date, category, city, or status. Categories,
the city, and areas are shared seed data and are never created or deleted.

Expected loaded counts are: 1 merchant user, 4 merchant-store links, 4 stores,
4 branches, 8 offers, 8 deal images, and 16 media assets. Offer dates are
calculated once at load time from the UTC execution date: they start yesterday
and end after the documented per-offer offsets, keeping the sample offers
active at load time.

## Required environment

Every database command requires both variables in the calling process:

```powershell
$env:DATABASE_URL = 'postgresql://USER:PASSWORD@localhost:5432/affario_showcase'
$env:AFFARIO_ALLOW_SHOWCASE_DATA = 'true'
```

The guard accepts only PostgreSQL URLs whose database name contains
`_showcase` or `_demo`. It rejects malformed URLs, missing opt-in, production,
staging, prod, live, primary, main, or real database names, production-like
hosts, and production-like environment values. It displays only host, port,
database name, and environment classification—never credentials.

## Commands

Run from the repository root.

1. Validate the approved local media package (no database, no network, no
   writes):

   ```powershell
   python backend/scripts/showcase/prepare-showcase-media.py
   ```

2. Validate the canonical dataset and shared seed references without writes:

   ```powershell
   node backend/scripts/showcase/load-showcase.mjs
   ```

3. Load or update only the deterministic Showcase records. Rerunning this is
   idempotent; it upserts fixed records and copies only the exact fixed
   `showcase-<UUID>.webp` upload filenames.

   ```powershell
   node backend/scripts/showcase/load-showcase.mjs --execute
   ```

4. Verify the local media only, or verify the loaded database records and all
   expected relationships:

   ```powershell
   node backend/scripts/showcase/verify-showcase.mjs
   node backend/scripts/showcase/verify-showcase.mjs --database
   ```

5. Print the exact removal plan. This connects only after the safety guard and
   makes no changes by default:

   ```powershell
   node backend/scripts/showcase/remove-showcase.mjs
   ```

6. Confirm removal. This deletes only the fixed ownership-contract IDs in
   foreign-key-safe order, then only the exact corresponding local upload
   filenames. It preserves shared locations/categories and unrelated data.

   ```powershell
   $env:AFFARIO_CONFIRM_REMOVE_SHOWCASE = 'true'
   node backend/scripts/showcase/remove-showcase.mjs
   ```

Any failed validation exits non-zero. No script performs network access, media
downloads, image generation, contact-sheet creation, or writes under
`design/demo_content`. Runtime media is read from `backend/showcase_media`; the
selected operational manifest is `design/demo_content/ASSET_VALIDATION.csv`.
