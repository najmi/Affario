# Showcase scripts

These are local/demo utilities, not production deployment tools. The operational source of truth is the `.mjs` files. The adjacent `.ts` files are retained historical placeholders and are not executed by package scripts or this README.

The frozen visual review reduced the package to four stores and eight offers. Rejected assets are retained for audit but are never loader inputs.

Only the media paths referenced by `showcase-data.mjs` are required for the active loader. Other `backend/showcase_media` files are optional archive and excluded from default staging. Originals in `design/demo_content/stores/*/originals/` and generated previews/contact sheets are not runtime inputs. The `.ts` Showcase files are inert historical placeholders and are excluded from default staging pending a later owner decision to remove or archive them.

## Database safety

Every Showcase command that connects to PostgreSQL requires all of the following:

- `AFFARIO_SHOWCASE_DATABASE=true` or `1`;
- a valid PostgreSQL `DATABASE_URL` whose database name contains `_showcase` or `_demo`;
- no `NODE_ENV`, `APP_ENV`, or `DEPLOYMENT_ENV` indicating production, staging, prod, or live.

`affario_db`, `affario_e2e`, production, staging, and live database names are rejected. The guard never logs a connection string or credentials.

Copy `backend/.env.showcase.example` to the ignored `backend/.env.showcase` and supply local Showcase-only credentials. Environment variables take precedence; otherwise the scripts read `.env.showcase`, then `backend/.env`. A general `.env` is still rejected unless it explicitly satisfies the Showcase contract.

## Commands

- Filesystem-only verification, with no database connection: `node backend/scripts/showcase/verify-showcase.mjs`
- Guarded loader dry run: `node backend/scripts/showcase/load-showcase.mjs`
- Guarded database load: `node backend/scripts/showcase/load-showcase.mjs --execute`
- Guarded database verification: `node backend/scripts/showcase/verify-showcase.mjs --database`
- Non-destructive removal preview: `node backend/scripts/showcase/remove-showcase.mjs`

`remove-showcase.mjs` remains dry-run only and rejects `--execute`; it has no database or file mutation path. Do not copy any Showcase command into production automation.

The loader and verifier use the repository's existing Node.js runtime and the existing `pg` dependency. Asset preparation additionally uses Python with Pillow.
