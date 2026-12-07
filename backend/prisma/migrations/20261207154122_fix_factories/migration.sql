/*
  Warnings:

  - A unique constraint covering the columns `[code]` on the table `factory_customer` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `code` to the `factory_customer` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "factory_customer" ADD COLUMN     "code" VARCHAR(3) NOT NULL,
ADD COLUMN     "deactivated_at" TIMESTAMPTZ(6),
ADD COLUMN     "deactivated_by_user_id" INTEGER,
ADD COLUMN     "deactivation_reason" VARCHAR(255),
ALTER COLUMN "cuit" DROP NOT NULL;

-- AlterTable
ALTER TABLE "manager_customer" ADD COLUMN     "deactivated_at" TIMESTAMPTZ(6),
ADD COLUMN     "deactivated_by_user_id" INTEGER,
ADD COLUMN     "deactivation_reason" VARCHAR(255);

-- CreateIndex
CREATE UNIQUE INDEX "factory_customer_code_key" ON "factory_customer"("code");

-- AddForeignKey
ALTER TABLE "factory_customer" ADD CONSTRAINT "factory_customer_deactivated_by_user_id_fkey" FOREIGN KEY ("deactivated_by_user_id") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manager_customer" ADD CONSTRAINT "manager_customer_deactivated_by_user_id_fkey" FOREIGN KEY ("deactivated_by_user_id") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "factory_customer_cuit_active_key" RENAME TO "factory_customer_cuit_key";

-- Código de fábrica: 3 caracteres alfanuméricos en mayúsculas.
ALTER TABLE "factory_customer"
  ADD CONSTRAINT "factory_customer_code_format_check" CHECK ("code" ~ '^[A-Z0-9]{3}$');

-- El CUIT ahora es único entre todas las fábricas (lo crea Prisma como factory_customer_cuit_key).
-- Se saca el índice parcial anterior, que solo miraba las activas.
DROP INDEX IF EXISTS "factory_customer_cuit_active_key";

-- Nombre único entre fábricas activas, sin distinguir mayúsculas ni acentos.
-- unaccent() no es IMMUTABLE, así que no se puede usar directo en un índice: