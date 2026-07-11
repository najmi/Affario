-- AlterTable
ALTER TABLE "store_requests" ADD COLUMN     "google_maps_url" TEXT;

-- CreateTable
CREATE TABLE "user_otp_challenges" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "phone" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 5,
    "consumed_at" TIMESTAMPTZ,
    "ip_address" INET,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_otp_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "favorite_categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorite_categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_otp_challenges_phone_created_at_idx" ON "user_otp_challenges"("phone", "created_at");

-- CreateIndex
CREATE INDEX "user_otp_challenges_expires_at_idx" ON "user_otp_challenges"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "favorite_categories_user_id_category_id_key" ON "favorite_categories"("user_id", "category_id");
