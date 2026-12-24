-- Merchant reports read one store's events inside a date range.
CREATE INDEX IF NOT EXISTS "analytics_events_store_id_created_at_event_type_idx"
  ON "analytics_events" ("store_id", "created_at", "event_type");
