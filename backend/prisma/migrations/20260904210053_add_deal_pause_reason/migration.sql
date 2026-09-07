-- AlterTable
ALTER TABLE "deals" ADD COLUMN     "pause_reason" TEXT,
ADD COLUMN     "paused_at" TIMESTAMPTZ;
