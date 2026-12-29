-- AlterTable
ALTER TABLE "file" ADD COLUMN     "next_attempt_at" TIMESTAMPTZ(6),
ADD COLUMN     "processing_attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "processing_locked_at" TIMESTAMPTZ(6);

CREATE INDEX "file_pending_preview_idx"
  ON "file" ("next_attempt_at", "created_at")
  WHERE "upload_confirmed_at" IS NOT NULL AND "processed_at" IS NULL;