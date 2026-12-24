# Release foundation handover

## Verification on 2026-11-06

- Backend `npm run build`: PASS.
- Focused Jest suites: 7 passed, 85 tests passed (release foundation, health,
  production security, staging security, guards, OTP provider, validation).
- Generated OpenAPI parsed successfully: 79 paths including readiness and user OTP.
- iOS Info.plist XML parsing: PASS; platform permission behavior not device-tested.
- `git diff --check`: PASS. HEAD unchanged at aa52739fc1ab297dbc0807de96ee8b5bdb0afaec.
- No schema/migration/backend lockfile changes. Pre-existing dirty files preserved.
- Docker executable unavailable: image build/run NOT VERIFIED.
- Android SDK 36 build/signing and iOS Archive/signing/device tests NOT VERIFIED.
- No live PostgreSQL readiness, migration replay or restore test performed.
- Security headers are implemented directly without adding Helmet/dependencies.
  They are a baseline, not a complete OWASP compliance claim. Generic request/response
  schemas in generated OpenAPI still require enrichment where controllers lack DTO metadata.

Status: foundation implemented; staging/production not deployed. No migration,
seed, database write, release signing or store upload was performed in this batch.

## Local development

Use the official checkout C:\Affario (never the historical OneDrive copy).
Start the local database with `docker compose up -d` from the root. From backend,
use `npm ci`, `npm run prisma:generate`, `npm run build`, `npm test`, then
`npm run start:dev` with backend/.env configured. Existing local data must be
preserved; migrate/seed/reset commands require an explicit database decision.

## Backend image and configuration

Build from backend: `docker build -t affario-backend:review .`.
The image runs as node, starts compiled JS, and does not apply migrations or seed.
Use the staging/production example matching the intended environment, with secrets
in the hosting secret manager. Templates intentionally have empty required values.
Provide PostgreSQL DATABASE_URL (private endpoint and verified TLS per host), three
independent random auth secrets, real OTP provider, exact HTTPS CORS origins and
PORT. Set TRUST_PROXY_CIDRS only to actual ingress addresses; isolate the origin
from direct internet access. Terminate HTTPS at the ingress. The Backend emits
basic JSON request completion logs without body, URL, token or phone contents.
Configure collection, access control, retention and alerts with the chosen host.

Swagger UI/JSON routes are registered only in development/test. After building,
`npm run openapi:export --silent` writes current controller OpenAPI JSON to stdout
without listening or initializing a DB connection. Use a development environment
for export. The hand-written api/openapi/OPENAPI_DRAFT.yaml is historical only;
controller-generated metadata may still need request/response DTO enrichment.

## Database release procedure

Prisma schema and backend/prisma/migrations are the only executable release source.
`npm run prisma:deploy` (or `db:migrate`) applies pending Prisma migrations.
Never apply database/migrations/0001_initial_schema.sql alongside Prisma: it is a
historical draft. Never use migrate dev, db push, reset or development seed in
staging/production. db:seed now delegates to guarded Prisma seed; db:reset has an
environment preflight too. Raw Prisma/SQL tools bypass wrappers: restrict DB roles.

Before deployment: approve target database identity, take a verified backup, replay
migrations on an isolated blank staging database and compare schema to the client.
For a pre-existing SQL-created database, review drift and establish a baseline;
do not blindly run deploy or mark migrations applied. Run migration as a separate
one-off job once, then deploy the app and check /health/ready plus smoke tests.
Never use demo seed accounts in staging/production.

## Admin accounts

`prisma:deploy` creates the standard roles and permissions in every environment
(migration `20261212130000_reference_roles_permissions`). Create the first super
admin once, from the deployed backend image, after migrations:

```text
npm run admin:create -- --email you@affario.ly --name "Your Name"
```

It prints a one-time temporary password. Sign in to the Admin Panel and change
it under «حسابي» (My account) immediately. After that, manage every other admin
from «المستخدمون والصلاحيات»: create (one-time password shown once), change role,
disable (ends their sessions at once) and reset password. Every action is in
«سجل النشاط» (audit log). Safety rules: nobody changes their own role or status,
only a super admin manages super admins, and the last active super admin can't be
disabled or demoted.

Rollback: roll back application only when schema remains backward compatible.
Otherwise approve a forward repair or restore to a separate database and validate
before switching traffic. Prisma has no automatic safe down-migration. Define
RPO/RTO, encrypted backups, retention, PITR and a restore rehearsal with the host.

## Health, media and ownership

/health and /health/live indicate process liveness; /health/ready probes SELECT 1
and returns 503 on failure. Configure ingress readiness separately from liveness
and set PostgreSQL connection/query timeouts in the deployment URL.
Media is STILL LOCAL. Mount a persistent writable MEDIA_UPLOAD_ROOT for isolated
staging, with backups. Production S3/CDN integration is pending. Never run multiple
instances with separate local upload directories. Distributed rate limits are pending.
Merchant ownership remains enforced by assignment-scoped service queries.
The unused legacy OwnershipGuard now rejects access instead of allowing everything.

## Mobile release

Android compile/target SDK is explicitly 36. Install SDK 36 and validate the merged
manifest and an actual signed AAB. Supply the owner-approved package ID before
release; com.example remains a blocker. Configure ignored android/key.properties
or AFFARIO_RELEASE_STORE_FILE/STORE_PASSWORD/KEY_ALIAS/KEY_PASSWORD. Keep a secure
recoverable owner-held upload key. Build using the approved HTTPS
AFFARIO_API_BASE_URL and AFFARIO_MERCHANT_PANEL_URL via --dart-define, with a unique
version/build number. Optional menu links: AFFARIO_SUPPORT_URL (https://wa.me/…,
mailto: or web; shows "تواصل معنا") and AFFARIO_POLICIES_URL (terms and privacy
policy, which the stores require; shows "الشروط والسياسات"). Each item is hidden
until its link is set. Also pass the owner-approved HTTPS AFFARIO_PUBLIC_APP_URL (the
app's download or landing page): shared offers, stores and "share Affario" add this
link, and without it shares go out as text only. Validate release on physical
Android devices.

iOS now declares foreground location purpose. On macOS/Xcode, set the owner-owned
bundle ID and Apple Team, resolve packages, verify entitlements and permission
prompts on iPhone, Archive and validate signing before TestFlight. No iOS Archive
or signing validation has been performed on Windows.

## Owner handover requirements / remaining blockers

Approve a clean release commit, final package/bundle IDs, Play/App Store access,
Android upload key and Apple Team, hosting/DB/storage/OTP accounts and DNS access.
Provide real OTP integration and delivery verification, media storage, backup/PITR,
monitoring destination, retention policy and incident owner. In-app account
deletion exists (Menu > حذف الحساب, `DELETE /users/me`); Google Play also asks
for a web page where people can request deletion without the app, and a privacy
policy link. The privacy review remains a release blocker. A passing build alone does not
prove store or production readiness.
