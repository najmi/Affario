-- Add nullable subcategory persistence for merchant offers.
ALTER TABLE "deals" ADD COLUMN "subcategory_id" UUID;

ALTER TABLE "deals"
  ADD CONSTRAINT "deals_subcategory_id_fkey"
  FOREIGN KEY ("subcategory_id") REFERENCES "subcategories"("id")
  ON DELETE SET NULL
  ON UPDATE CASCADE;

CREATE INDEX "deals_subcategory_id_idx" ON "deals"("subcategory_id");
