-- AlterTable
ALTER TABLE "store_request_submissions" ADD COLUMN     "submitter_name" TEXT,
ADD COLUMN     "submitter_phone" TEXT;

-- AlterTable
ALTER TABLE "store_requests" ADD COLUMN     "branch_count" INTEGER,
ADD COLUMN     "contact_person_name" TEXT;
