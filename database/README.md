# Database

Database workspace for schema drafts, migrations, seed data, and diagrams.

## Current structure

- `schema` - Current schema drafts.
- `migrations` - SQL migration files.
- `seeds` - SQL seed data.
- `diagrams` - Future ERD and model diagrams.

## Sprint 4.0B files

- `migrations/0001_initial_schema.sql` - Initial PostgreSQL schema derived from
  the approved MVP schema draft.
- `seeds/0001_core_seed.sql` - Baseline roles, permissions, role-permission
  assignments, categories, cities, areas, and deal templates.

## Source docs

- `docs/04_Data_API/DATA_MODEL_DRAFT.md`
- `docs/02_Requirements/BUSINESS_RULES.md`

## Guardrails

Do not add fields or entities that are not supported by the approved Data/API
docs without approval.
