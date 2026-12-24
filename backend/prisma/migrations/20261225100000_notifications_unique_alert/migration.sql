-- Alerts are grouped (one per store per day, one ending reminder per day),
-- so each alert carries a key that the alert job updates instead of adding
-- a second alert. `data` holds the grouped offer count.
ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "dedupe_key" TEXT;
ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "data" JSONB;
CREATE UNIQUE INDEX IF NOT EXISTS "notifications_user_id_dedupe_key_key"
  ON "notifications" ("user_id", "dedupe_key");
CREATE INDEX IF NOT EXISTS "notifications_user_id_created_at_idx"
  ON "notifications" ("user_id", "created_at");

-- Each person chooses which alerts they want.
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "alerts_new_offers" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "alerts_offer_ending" BOOLEAN NOT NULL DEFAULT true;
