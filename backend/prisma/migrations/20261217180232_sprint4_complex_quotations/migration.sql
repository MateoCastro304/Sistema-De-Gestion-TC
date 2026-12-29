/*
  Warnings:

  - You are about to drop the column `dismissal_reason` on the `quote_request` table. All the data in the column will be lost.
  - You are about to drop the column `dismissed_at` on the `quote_request` table. All the data in the column will be lost.
  - You are about to drop the column `dismissed_by_user_id` on the `quote_request` table. All the data in the column will be lost.
  - Added the required column `description_key` to the `quote_item` table without a default value. This is not possible if the table is not empty.
  - Added the required column `own_cost` to the `quote_item` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "purchase_order_type_enum" AS ENUM ('FORMAL', 'INFORMAL');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "document_type_enum" ADD VALUE 'PURCHASE_ORDER';
ALTER TYPE "document_type_enum" ADD VALUE 'QUOTE_DOCUMENT';

-- AlterEnum
ALTER TYPE "status_scope_enum" ADD VALUE 'WORK_ORDER';

-- DropForeignKey
ALTER TABLE "quote_request" DROP CONSTRAINT "quote_request_dismissed_by_user_id_fkey";

-- DropIndex
DROP INDEX "quote_status_id_idx";

-- AlterTable
ALTER TABLE "quote_item" ADD COLUMN     "agreed_unit_price" DECIMAL(12,2),
ADD COLUMN     "components_cost" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "description_key" VARCHAR(300) NOT NULL,
ADD COLUMN     "own_cost" DECIMAL(12,2) NOT NULL,
ADD COLUMN     "parent_item_id" INTEGER,
ALTER COLUMN "delivery_days" DROP NOT NULL,
ALTER COLUMN "general_discount_amount" DROP NOT NULL,
ALTER COLUMN "item_discount_amount" DROP NOT NULL,
ALTER COLUMN "gross_unit_price" DROP NOT NULL,
ALTER COLUMN "gross_total_price" DROP NOT NULL,
ALTER COLUMN "unit_price" DROP NOT NULL,
ALTER COLUMN "total_price" DROP NOT NULL;

-- AlterTable
ALTER TABLE "quote_request" DROP COLUMN "dismissal_reason",
DROP COLUMN "dismissed_at",
DROP COLUMN "dismissed_by_user_id";

-- CreateTable
CREATE TABLE "purchase_order" (
    "id" SERIAL NOT NULL,
    "quote_id" INTEGER NOT NULL,
    "type" "purchase_order_type_enum" NOT NULL,
    "number" VARCHAR(60),
    "date" DATE NOT NULL,
    "document_file_id" UUID,
    "notes" VARCHAR(1000),
    "registered_by_user_id" INTEGER NOT NULL,
    "registered_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "purchase_order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quote_document" (
    "id" SERIAL NOT NULL,
    "quote_id" INTEGER NOT NULL,
    "file_id" UUID NOT NULL,
    "components_detail" VARCHAR(20) NOT NULL,
    "discounts_detail" VARCHAR(20) NOT NULL,
    "generated_by_user_id" INTEGER NOT NULL,
    "generated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quote_document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quote_request_status_change" (
    "id" SERIAL NOT NULL,
    "quote_request_id" INTEGER NOT NULL,
    "from_status_id" INTEGER,
    "to_status_id" INTEGER NOT NULL,
    "changed_by_user_id" INTEGER,
    "reason" VARCHAR(500),
    "changed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quote_request_status_change_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quote_status_change" (
    "id" SERIAL NOT NULL,
    "quote_id" INTEGER NOT NULL,
    "from_status_id" INTEGER,
    "to_status_id" INTEGER NOT NULL,
    "changed_by_user_id" INTEGER,
    "reason" VARCHAR(500),
    "changed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quote_status_change_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_order" (
    "id" SERIAL NOT NULL,
    "quote_item_id" INTEGER NOT NULL,
    "status_id" INTEGER NOT NULL,
    "agreed_delivery_date" DATE NOT NULL,
    "delayed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "work_order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_order_status_change" (
    "id" SERIAL NOT NULL,
    "work_order_id" INTEGER NOT NULL,
    "from_status_id" INTEGER,
    "to_status_id" INTEGER NOT NULL,
    "changed_by_user_id" INTEGER,
    "reason" VARCHAR(500),
    "changed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "work_order_status_change_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "purchase_order_quote_id_key" ON "purchase_order"("quote_id");

-- CreateIndex
CREATE UNIQUE INDEX "purchase_order_document_file_id_key" ON "purchase_order"("document_file_id");

-- CreateIndex
CREATE UNIQUE INDEX "quote_document_file_id_key" ON "quote_document"("file_id");

-- CreateIndex
CREATE INDEX "quote_document_quote_id_idx" ON "quote_document"("quote_id");

-- CreateIndex
CREATE INDEX "quote_request_status_change_quote_request_id_changed_at_idx" ON "quote_request_status_change"("quote_request_id", "changed_at");

-- CreateIndex
CREATE INDEX "quote_status_change_quote_id_changed_at_idx" ON "quote_status_change"("quote_id", "changed_at");

-- CreateIndex
CREATE UNIQUE INDEX "work_order_quote_item_id_key" ON "work_order"("quote_item_id");

-- CreateIndex
CREATE INDEX "work_order_status_id_idx" ON "work_order"("status_id");

-- CreateIndex
CREATE INDEX "work_order_status_change_work_order_id_changed_at_idx" ON "work_order_status_change"("work_order_id", "changed_at");

-- CreateIndex
CREATE INDEX "quote_status_id_expires_at_idx" ON "quote"("status_id", "expires_at");

-- CreateIndex
CREATE INDEX "quote_quote_request_id_status_id_idx" ON "quote"("quote_request_id", "status_id");

-- CreateIndex
CREATE INDEX "quote_item_parent_item_id_idx" ON "quote_item"("parent_item_id");

-- CreateIndex
CREATE INDEX "quote_item_quote_id_description_key_idx" ON "quote_item"("quote_id", "description_key");

-- AddForeignKey
ALTER TABLE "quote_item" ADD CONSTRAINT "quote_item_parent_item_id_fkey" FOREIGN KEY ("parent_item_id") REFERENCES "quote_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "quote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_document_file_id_fkey" FOREIGN KEY ("document_file_id") REFERENCES "file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_registered_by_user_id_fkey" FOREIGN KEY ("registered_by_user_id") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_document" ADD CONSTRAINT "quote_document_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "quote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_document" ADD CONSTRAINT "quote_document_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_document" ADD CONSTRAINT "quote_document_generated_by_user_id_fkey" FOREIGN KEY ("generated_by_user_id") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_request_status_change" ADD CONSTRAINT "quote_request_status_change_quote_request_id_fkey" FOREIGN KEY ("quote_request_id") REFERENCES "quote_request"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_request_status_change" ADD CONSTRAINT "quote_request_status_change_from_status_id_fkey" FOREIGN KEY ("from_status_id") REFERENCES "status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_request_status_change" ADD CONSTRAINT "quote_request_status_change_to_status_id_fkey" FOREIGN KEY ("to_status_id") REFERENCES "status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_request_status_change" ADD CONSTRAINT "quote_request_status_change_changed_by_user_id_fkey" FOREIGN KEY ("changed_by_user_id") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_status_change" ADD CONSTRAINT "quote_status_change_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "quote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_status_change" ADD CONSTRAINT "quote_status_change_from_status_id_fkey" FOREIGN KEY ("from_status_id") REFERENCES "status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_status_change" ADD CONSTRAINT "quote_status_change_to_status_id_fkey" FOREIGN KEY ("to_status_id") REFERENCES "status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_status_change" ADD CONSTRAINT "quote_status_change_changed_by_user_id_fkey" FOREIGN KEY ("changed_by_user_id") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_order" ADD CONSTRAINT "work_order_quote_item_id_fkey" FOREIGN KEY ("quote_item_id") REFERENCES "quote_item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_order" ADD CONSTRAINT "work_order_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_order_status_change" ADD CONSTRAINT "work_order_status_change_work_order_id_fkey" FOREIGN KEY ("work_order_id") REFERENCES "work_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_order_status_change" ADD CONSTRAINT "work_order_status_change_from_status_id_fkey" FOREIGN KEY ("from_status_id") REFERENCES "status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_order_status_change" ADD CONSTRAINT "work_order_status_change_to_status_id_fkey" FOREIGN KEY ("to_status_id") REFERENCES "status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_order_status_change" ADD CONSTRAINT "work_order_status_change_changed_by_user_id_fkey" FOREIGN KEY ("changed_by_user_id") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
