-- Merchant performance counts a store's events by type on every visit.
-- Without this index each count scanned the whole events table.
CREATE INDEX "analytics_events_store_id_event_type_idx" ON "analytics_events"("store_id", "event_type");
