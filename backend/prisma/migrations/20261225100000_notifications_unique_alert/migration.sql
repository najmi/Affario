-- One alert of each kind per person and offer, so the alert job can run
-- repeatedly without sending the same alert twice.
CREATE UNIQUE INDEX IF NOT EXISTS "notifications_user_id_type_entity_id_key"
  ON "notifications" ("user_id", "type", "entity_id");
CREATE INDEX IF NOT EXISTS "notifications_user_id_created_at_idx"
  ON "notifications" ("user_id", "created_at");
