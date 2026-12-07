-- Seed mínimo: lo que el sistema necesita para funcionar en cualquier entorno (deploy, desarrollo y
-- tests de integración). Es SQL y no TypeScript porque la imagen de producción no tiene ts-node ni el
-- código fuente; sí tiene el CLI de Prisma. Se corre con `npx prisma db seed`.
--
-- Idempotente: se puede ejecutar todas las veces que haga falta.
-- Los datos de demostración no van acá: están en `prisma/populate.ts` (`make populate`).

-- Estados (ADR-016). El `scope` dice a qué entidad pertenece cada uno; la máquina de estados vive en
-- `docs/dominio/06-maquinas-de-estado.md`.
INSERT INTO "status" ("name", "scope") VALUES
    ('PENDING', 'QUOTE_REQUEST'),
    ('IN_QUOTATION', 'QUOTE_REQUEST'),
    ('CONCLUDED', 'QUOTE_REQUEST'),
    ('DISMISSED', 'QUOTE_REQUEST'),
    ('DRAFT', 'QUOTE'),
    ('QUOTED', 'QUOTE'),
    ('EXPIRED', 'QUOTE'),
    ('AWARDED', 'QUOTE'),
    ('PARTIALLY_AWARDED', 'QUOTE'),
    ('PROCESSING', 'PREVIEW'),
    ('READY', 'PREVIEW'),
    ('NO_PREVIEW', 'PREVIEW')
ON CONFLICT ("scope", "name") DO NOTHING;
