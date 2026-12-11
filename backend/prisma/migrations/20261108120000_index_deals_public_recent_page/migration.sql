-- Let PostgreSQL scan recent offers in page order while allowing writes.
CREATE INDEX CONCURRENTLY "deals_status_created_at_id_idx"
ON "deals" ("status", "created_at" DESC, "id" DESC);
