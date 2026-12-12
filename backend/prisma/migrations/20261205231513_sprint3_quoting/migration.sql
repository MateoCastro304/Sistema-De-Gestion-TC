/*
  Warnings:

  - The values [BLUEPRINT,REFERENCE_PART_PHOTO,DESIGN_3D,OTHER] on the enum `document_type_enum` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `uploaded_at` on the `file` table. All the data in the column will be lost.
  - You are about to drop the column `descp` on the `quote_request` table. All the data in the column will be lost.
  - You are about to drop the column `is_active` on the `quote_request` table. All the data in the column will be lost.
  - You are about to drop the column `order_number` on the `quote_request` table. All the data in the column will be lost.
  - You are about to drop the column `req_date` on the `quote_request` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[number]` on the table `quote_request` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `uploaded_by_user_id` to the `file` table without a default value. This is not possible if the table is not empty.
  - Added the required column `assigned_user_id` to the `quote_request` table without a default value. This is not possible if the table is not empty.
  - Added the required column `created_by_user_id` to the `quote_request` table without a default value. This is not possible if the table is not empty.
  - Added the required column `description` to the `quote_request` table without a default value. This is not possible if the table is not empty.
  - Added the required column `description_key` to the `quote_request` table without a default value. This is not possible if the table is not empty.
  - Added the required column `number` to the `quote_request` table without a default value. This is not possible if the table is not empty.
  - Added the required column `request_date` to the `quote_request` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "quote_request_status_enum" AS ENUM ('PENDING', 'IN_QUOTATION', 'CONCLUDED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "quote_status_enum" AS ENUM ('DRAFT', 'QUOTED', 'EXPIRED', 'AWARDED', 'PARTIALLY_AWARDED');

-- CreateEnum
CREATE TYPE "currency_enum" AS ENUM ('ARS', 'USD');

-- CreateEnum
CREATE TYPE "item_type_enum" AS ENUM ('SINGLE_PART', 'ASSEMBLY', 'REPAIR');

-- CreateEnum
CREATE TYPE "measure_unit_enum" AS ENUM ('KG', 'M');

-- CreateEnum
CREATE TYPE "preview_status_enum" AS ENUM ('PROCESSING', 'READY', 'NO_PREVIEW');

-- CreateEnum
CREATE TYPE "preview_format_enum" AS ENUM ('PDF', 'GLB', 'IMAGE');

-- AlterEnum
BEGIN;
CREATE TYPE "document_type_enum_new" AS ENUM ('REQUEST_PDF', 'DRAWING', 'PATTERN_PHOTO', 'MODEL_3D');
ALTER TABLE "file" ALTER COLUMN "document_type" TYPE "document_type_enum_new" USING ("document_type"::text::"document_type_enum_new");
ALTER TYPE "document_type_enum" RENAME TO "document_type_enum_old";
ALTER TYPE "document_type_enum_new" RENAME TO "document_type_enum";
DROP TYPE "public"."document_type_enum_old";
COMMIT;

-- AlterEnum
ALTER TYPE "session_end_reason_enum" ADD VALUE 'PASSWORD_CHANGED';

-- AlterTable
ALTER TABLE "file" DROP COLUMN "uploaded_at",
ADD COLUMN     "part_id" INTEGER,
ADD COLUMN     "preview_format" "preview_format_enum",
ADD COLUMN     "preview_key" VARCHAR(1024),
ADD COLUMN     "preview_status" "preview_status_enum" NOT NULL DEFAULT 'PROCESSING',
ADD COLUMN     "printable_key" VARCHAR(1024),
ADD COLUMN     "processed_at" TIMESTAMPTZ(6),
ADD COLUMN     "processing_error" VARCHAR(1000),
ADD COLUMN     "thumbnail_key" VARCHAR(1024),
ADD COLUMN     "upload_confirmed_at" TIMESTAMPTZ(6),
ADD COLUMN     "uploaded_by_user_id" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "quote_request" DROP COLUMN "descp",
DROP COLUMN "is_active",
DROP COLUMN "order_number",
DROP COLUMN "req_date",
ADD COLUMN     "assigned_user_id" INTEGER NOT NULL,
ADD COLUMN     "created_by_user_id" INTEGER NOT NULL,
ADD COLUMN     "customer_reference" VARCHAR(60),
ADD COLUMN     "description" VARCHAR(1000) NOT NULL,
ADD COLUMN     "description_key" VARCHAR(1000) NOT NULL,
ADD COLUMN     "dismissal_reason" VARCHAR(500),
ADD COLUMN     "dismissed_at" DATE,
ADD COLUMN     "dismissed_by_user_id" INTEGER,
ADD COLUMN     "last_quote_sequence" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "number" INTEGER NOT NULL,
ADD COLUMN     "request_date" DATE NOT NULL,
ADD COLUMN     "status" "quote_request_status_enum" NOT NULL DEFAULT 'PENDING';

-- CreateTable
CREATE TABLE "file_download" (
    "id" BIGSERIAL NOT NULL,
    "file_id" UUID NOT NULL,
    "user_id" INTEGER NOT NULL,
    "downloaded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "file_download_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "part" (
    "id" SERIAL NOT NULL,
    "factory_id" INTEGER NOT NULL,
    "drawing_number" VARCHAR(60),
    "drawing_key" VARCHAR(60),
    "revision" VARCHAR(20),
    "revision_key" VARCHAR(20) NOT NULL DEFAULT '',
    "variant" VARCHAR(500),
    "variant_key" VARCHAR(500) NOT NULL DEFAULT '',
    "internal_sequence" SMALLINT,
    "internal_code" VARCHAR(8),
    "name" VARCHAR(120) NOT NULL,
    "created_by_user_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "part_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quote" (
    "id" SERIAL NOT NULL,
    "quote_request_id" INTEGER NOT NULL,
    "sequence" INTEGER NOT NULL,
    "status" "quote_status_enum" NOT NULL DEFAULT 'DRAFT',
    "responsible_user_id" INTEGER NOT NULL,
    "currency" "currency_enum" NOT NULL,
    "exchange_rate" DECIMAL(12,2) NOT NULL,
    "validity_days" INTEGER NOT NULL,
    "notes" VARCHAR(1000),
    "quoted_at" DATE,
    "expires_at" DATE,
    "payment_terms" VARCHAR(200),
    "general_discount_percentage" DECIMAL(5,2),
    "general_discount_reason" VARCHAR(200),
    "down_payment_percentage" DECIMAL(5,2),
    "subtotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "general_discount_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "item_discounts_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "final_price" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "down_payment_amount" DECIMAL(12,2),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quote_item" (
    "id" SERIAL NOT NULL,
    "quote_id" INTEGER NOT NULL,
    "item_type" "item_type_enum" NOT NULL,
    "part_id" INTEGER NOT NULL,
    "description" VARCHAR(300) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "delivery_days" INTEGER NOT NULL,
    "discount_percentage" DECIMAL(5,2),
    "discount_reason" VARCHAR(200),
    "batch_cost" DECIMAL(12,2) NOT NULL,
    "unit_cost" DECIMAL(12,2) NOT NULL,
    "total_cost" DECIMAL(12,2) NOT NULL,
    "general_discount_amount" DECIMAL(12,2) NOT NULL,
    "item_discount_amount" DECIMAL(12,2) NOT NULL,
    "gross_unit_price" DECIMAL(12,2) NOT NULL,
    "gross_total_price" DECIMAL(12,2) NOT NULL,
    "unit_price" DECIMAL(12,2) NOT NULL,
    "total_price" DECIMAL(12,2) NOT NULL,
    "last_own_process_id" INTEGER NOT NULL DEFAULT 0,
    "last_outsourced_process_id" INTEGER NOT NULL DEFAULT 0,
    "last_spare_part_id" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quote_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quoted_material" (
    "quote_item_id" INTEGER NOT NULL,
    "material_id" INTEGER NOT NULL,
    "supplier_id" INTEGER NOT NULL,
    "presentation" VARCHAR(100) NOT NULL,
    "unit" "measure_unit_enum" NOT NULL,
    "quantity" DECIMAL(10,2) NOT NULL,
    "unit_price" DECIMAL(12,2) NOT NULL,
    "cost" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "quoted_material_pkey" PRIMARY KEY ("quote_item_id")
);

-- CreateTable
CREATE TABLE "quoted_own_process" (
    "quote_item_id" INTEGER NOT NULL,
    "id" INTEGER NOT NULL,
    "process_type_id" INTEGER NOT NULL,
    "description" VARCHAR(300) NOT NULL,
    "hours_per_unit" DECIMAL(10,2) NOT NULL,
    "hourly_rate" DECIMAL(12,2) NOT NULL,
    "cost_per_unit" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "quoted_own_process_pkey" PRIMARY KEY ("quote_item_id","id")
);

-- CreateTable
CREATE TABLE "quoted_outsourced_process" (
    "quote_item_id" INTEGER NOT NULL,
    "id" INTEGER NOT NULL,
    "supplier_id" INTEGER NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(300) NOT NULL,
    "total_cost" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "quoted_outsourced_process_pkey" PRIMARY KEY ("quote_item_id","id")
);

-- CreateTable
CREATE TABLE "quoted_painting" (
    "quote_item_id" INTEGER NOT NULL,
    "supplier_id" INTEGER NOT NULL,
    "paint_type" VARCHAR(100) NOT NULL,
    "liters" DECIMAL(10,2) NOT NULL,
    "price_per_liter" DECIMAL(12,2) NOT NULL,
    "supply_cost" DECIMAL(12,2) NOT NULL,
    "hours_per_unit" DECIMAL(10,2) NOT NULL,
    "hourly_rate" DECIMAL(12,2) NOT NULL,
    "labor_cost_per_unit" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "quoted_painting_pkey" PRIMARY KEY ("quote_item_id")
);

-- CreateTable
CREATE TABLE "quoted_spare_part" (
    "quote_item_id" INTEGER NOT NULL,
    "id" INTEGER NOT NULL,
    "supplier_id" INTEGER NOT NULL,
    "description" VARCHAR(200) NOT NULL,
    "quantity_per_unit" DECIMAL(10,2) NOT NULL,
    "unit_price" DECIMAL(12,2) NOT NULL,
    "cost_per_unit" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "quoted_spare_part_pkey" PRIMARY KEY ("quote_item_id","id")
);

-- CreateTable
CREATE TABLE "quoted_item_file" (
    "quote_item_id" INTEGER NOT NULL,
    "file_id" UUID NOT NULL,

    CONSTRAINT "quoted_item_file_pkey" PRIMARY KEY ("quote_item_id","file_id")
);

-- CreateIndex
CREATE INDEX "file_download_file_id_downloaded_at_idx" ON "file_download"("file_id", "downloaded_at");

-- CreateIndex
CREATE UNIQUE INDEX "part_factory_id_drawing_key_revision_key_variant_key_key" ON "part"("factory_id", "drawing_key", "revision_key", "variant_key");

-- CreateIndex
CREATE UNIQUE INDEX "part_factory_id_internal_sequence_key" ON "part"("factory_id", "internal_sequence");

-- CreateIndex
CREATE INDEX "quote_responsible_user_id_idx" ON "quote"("responsible_user_id");

-- CreateIndex
CREATE INDEX "quote_status_idx" ON "quote"("status");

-- CreateIndex
CREATE UNIQUE INDEX "quote_quote_request_id_sequence_key" ON "quote"("quote_request_id", "sequence");

-- CreateIndex
CREATE INDEX "quote_item_quote_id_idx" ON "quote_item"("quote_id");

-- CreateIndex
CREATE INDEX "quote_item_part_id_idx" ON "quote_item"("part_id");

-- CreateIndex
CREATE INDEX "quoted_item_file_file_id_idx" ON "quoted_item_file"("file_id");

-- CreateIndex
CREATE INDEX "file_entity_type_entity_id_idx" ON "file"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "file_part_id_idx" ON "file"("part_id");

-- CreateIndex
CREATE INDEX "file_upload_confirmed_at_created_at_idx" ON "file"("upload_confirmed_at", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "quote_request_number_key" ON "quote_request"("number");

-- CreateIndex
CREATE INDEX "quote_request_status_idx" ON "quote_request"("status");

-- CreateIndex
CREATE INDEX "quote_request_assigned_user_id_idx" ON "quote_request"("assigned_user_id");

-- CreateIndex
CREATE INDEX "quote_request_request_date_number_idx" ON "quote_request"("request_date" DESC, "number" DESC);

-- AddForeignKey
ALTER TABLE "file" ADD CONSTRAINT "file_part_id_fkey" FOREIGN KEY ("part_id") REFERENCES "part"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file" ADD CONSTRAINT "file_uploaded_by_user_id_fkey" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_download" ADD CONSTRAINT "file_download_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_download" ADD CONSTRAINT "file_download_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_request" ADD CONSTRAINT "quote_request_assigned_user_id_fkey" FOREIGN KEY ("assigned_user_id") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_request" ADD CONSTRAINT "quote_request_dismissed_by_user_id_fkey" FOREIGN KEY ("dismissed_by_user_id") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_request" ADD CONSTRAINT "quote_request_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "part" ADD CONSTRAINT "part_factory_id_fkey" FOREIGN KEY ("factory_id") REFERENCES "factory_customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "part" ADD CONSTRAINT "part_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote" ADD CONSTRAINT "quote_quote_request_id_fkey" FOREIGN KEY ("quote_request_id") REFERENCES "quote_request"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote" ADD CONSTRAINT "quote_responsible_user_id_fkey" FOREIGN KEY ("responsible_user_id") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_item" ADD CONSTRAINT "quote_item_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "quote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_item" ADD CONSTRAINT "quote_item_part_id_fkey" FOREIGN KEY ("part_id") REFERENCES "part"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quoted_material" ADD CONSTRAINT "quoted_material_quote_item_id_fkey" FOREIGN KEY ("quote_item_id") REFERENCES "quote_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quoted_material" ADD CONSTRAINT "quoted_material_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "material"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quoted_material" ADD CONSTRAINT "quoted_material_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quoted_own_process" ADD CONSTRAINT "quoted_own_process_quote_item_id_fkey" FOREIGN KEY ("quote_item_id") REFERENCES "quote_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quoted_own_process" ADD CONSTRAINT "quoted_own_process_process_type_id_fkey" FOREIGN KEY ("process_type_id") REFERENCES "process_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quoted_outsourced_process" ADD CONSTRAINT "quoted_outsourced_process_quote_item_id_fkey" FOREIGN KEY ("quote_item_id") REFERENCES "quote_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quoted_outsourced_process" ADD CONSTRAINT "quoted_outsourced_process_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quoted_painting" ADD CONSTRAINT "quoted_painting_quote_item_id_fkey" FOREIGN KEY ("quote_item_id") REFERENCES "quote_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quoted_painting" ADD CONSTRAINT "quoted_painting_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quoted_spare_part" ADD CONSTRAINT "quoted_spare_part_quote_item_id_fkey" FOREIGN KEY ("quote_item_id") REFERENCES "quote_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quoted_spare_part" ADD CONSTRAINT "quoted_spare_part_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quoted_item_file" ADD CONSTRAINT "quoted_item_file_quote_item_id_fkey" FOREIGN KEY ("quote_item_id") REFERENCES "quote_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quoted_item_file" ADD CONSTRAINT "quoted_item_file_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
