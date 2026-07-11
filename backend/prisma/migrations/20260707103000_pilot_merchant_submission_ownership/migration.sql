ALTER TABLE "store_requests"
  ADD COLUMN "merchant_user_id" UUID,
  ADD COLUMN "public_note" TEXT;

CREATE INDEX "store_requests_merchant_user_id_idx" ON "store_requests"("merchant_user_id");

ALTER TABLE "pilot_offer_submissions"
  ADD COLUMN "media_asset_id" UUID,
  ADD COLUMN "public_note" TEXT,
  ADD COLUMN "merchant_user_id" UUID;

CREATE INDEX "pilot_offer_submissions_merchant_user_id_idx" ON "pilot_offer_submissions"("merchant_user_id");
