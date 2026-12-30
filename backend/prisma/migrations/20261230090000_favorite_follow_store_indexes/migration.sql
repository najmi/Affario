-- Merchant reports count saves per offer and followers per store, and the
-- alerts job looks up a store's followers. Both tables were only indexed by
-- user first, so every lookup scanned the whole table (200,000 saves and
-- 150,000 follows in the load test).
CREATE INDEX "favorite_deals_deal_id_created_at_idx" ON "favorite_deals"("deal_id", "created_at");
CREATE INDEX "followed_stores_store_id_created_at_idx" ON "followed_stores"("store_id", "created_at");
