CREATE TABLE "pilot_offer_submissions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "store_request_id" UUID,
    "linked_store_id" UUID,
    "store_name" TEXT,
    "contact_name" TEXT,
    "contact_phone" TEXT,
    "whatsapp" TEXT,
    "offer_title" TEXT NOT NULL,
    "discount_percent" DECIMAL(5,2) NOT NULL,
    "description" TEXT,
    "start_date" DATE,
    "end_date" DATE NOT NULL,
    "area_id" UUID,
    "conditions" TEXT,
    "image_url" TEXT,
    "status" TEXT NOT NULL,
    "internal_notes" TEXT,
    "converted_deal_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pilot_offer_submissions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "pilot_offer_submissions_status_idx" ON "pilot_offer_submissions"("status");
CREATE INDEX "pilot_offer_submissions_linked_store_id_idx" ON "pilot_offer_submissions"("linked_store_id");
CREATE INDEX "pilot_offer_submissions_store_request_id_idx" ON "pilot_offer_submissions"("store_request_id");
