# Local development QA data workflow

This workflow is separate from `backend/scripts/showcase` and must not be used
to change the canonical Showcase dataset or its ownership contract.

It upserts only four deterministic `dev-qa-` stores, one active branch per
store, two active offers per store, and their matching WebP media from
`backend/showcase_media`. Existing records outside those deterministic IDs are
not selected, deleted, or updated.

The four Dev-QA-owned stores are بيتك أجمل, سكر وزبدة, تك بوينت, and نظارة.
The four matching identities already owned by canonical Showcase are not
created or updated by this workflow. Use `cleanup-dev-qa-duplicates.mjs` only
to remove the previously created deterministic duplicate IDs; it is dry-run by
default and requires both `--execute` and `--confirm-cleanup-9731-duplicates`.

The workflow is dry-run by default. It requires an explicit process-only
opt-in and a local/dev database name and host even for dry-run validation:

```powershell
$env:DATABASE_URL = 'postgresql://USER:PASSWORD@localhost:5432/affario_dev_qa'
$env:AFFARIO_ALLOW_DEV_QA_DATA = 'true'
node backend/scripts/dev-qa/load-dev-qa.mjs
```

Writes require the additional explicit flag:

```powershell
node backend/scripts/dev-qa/load-dev-qa.mjs --execute
```

The safety guard rejects missing opt-in, non-local hosts, production/staging/
live/primary/main/real-like database names or environments, and names that do
not explicitly contain a `dev`, `local`, or `qa` segment. The exact local
database name `affario_db` is also allowed only on localhost, 127.0.0.1, or
::1 with the same opt-in and environment protections. It prints only host,
port, database name, and environment classification.
