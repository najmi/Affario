-- Offer text search matches all text fields joined by chr(1) with ILIKE.
-- Without an index every search scanned the whole deals table (23 ms at
-- 12,000 offers, growing with the catalogue). The trigram index serves
-- ILIKE '%term%' and must keep exactly the expression in
-- PublicApiService.dealTextMatches. pg_trgm is a trusted extension
-- (PostgreSQL 13+), so the database owner can enable it.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX "deals_search_text_trgm_idx" ON "deals" USING gin ((
  COALESCE("title", '') || chr(1) ||
  COALESCE("description", '') || chr(1) ||
  COALESCE("display_discount_label", '') || chr(1) ||
  COALESCE("discount_type", '') || chr(1) ||
  COALESCE("terms", '') || chr(1) ||
  COALESCE("availability_note", '')
) gin_trgm_ops);
