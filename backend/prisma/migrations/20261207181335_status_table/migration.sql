/*
  Tabla `status` (ADR-016): reemplaza los enums quote_status_enum, quote_request_status_enum y
  preview_status_enum por filas de una tabla con alcance (`scope`).

  Sin datos que conservar (las bases se recrean) y sin filas: los estados los carga el seed.
  Los 4 CHECK que leían el estado (ck_file_ready_has_derivatives, ck_quote_request_dismissed_status,
  ck_quote_issued_data, ck_quote_draft_dates) se eliminan: la regla pasa a la aplicación.

  Warnings:

  - Se pierde la columna `preview_status` de `file`, `status` de `quote` y `status` de `quote_request`.
  - Las columnas `*_id` nuevas son NOT NULL sin default: la migración solo corre sobre tablas vacías.
*/

-- CreateEnum
CREATE TYPE "status_scope_enum" AS ENUM ('QUOTE_REQUEST', 'QUOTE', 'PREVIEW');

-- DropConstraint
ALTER TABLE "file" DROP CONSTRAINT "ck_file_ready_has_derivatives";
ALTER TABLE "quote_request" DROP CONSTRAINT "ck_quote_request_dismissed_status";
ALTER TABLE "quote" DROP CONSTRAINT "ck_quote_issued_data";
ALTER TABLE "quote" DROP CONSTRAINT "ck_quote_draft_dates";

-- DropIndex
DROP INDEX "quote_status_idx";

-- DropIndex
DROP INDEX "quote_request_status_idx";

-- AlterTable
ALTER TABLE "file" DROP COLUMN "preview_status",
ADD COLUMN     "preview_status_id" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "quote" DROP COLUMN "status",
ADD COLUMN     "status_id" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "quote_request" DROP COLUMN "status",
ADD COLUMN     "status_id" INTEGER NOT NULL;

-- DropEnum
DROP TYPE "preview_status_enum";

-- DropEnum
DROP TYPE "quote_request_status_enum";

-- DropEnum
DROP TYPE "quote_status_enum";

-- CreateTable
CREATE TABLE "status" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "scope" "status_scope_enum" NOT NULL,

    CONSTRAINT "status_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "status_scope_name_key" ON "status"("scope", "name");

-- CreateIndex
CREATE INDEX "quote_status_id_idx" ON "quote"("status_id");

-- CreateIndex
CREATE INDEX "quote_request_status_id_idx" ON "quote_request"("status_id");

-- AddForeignKey
ALTER TABLE "file" ADD CONSTRAINT "file_preview_status_id_fkey" FOREIGN KEY ("preview_status_id") REFERENCES "status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_request" ADD CONSTRAINT "quote_request_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote" ADD CONSTRAINT "quote_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
