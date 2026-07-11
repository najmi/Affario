-- AlterTable
ALTER TABLE "user_otp_challenges"
ADD COLUMN "channel" TEXT NOT NULL DEFAULT 'whatsapp',
ADD COLUMN "reason" TEXT,
ADD COLUMN "provider_status" TEXT,
ADD COLUMN "provider_message_id" TEXT,
ADD COLUMN "provider_error_code" TEXT;

