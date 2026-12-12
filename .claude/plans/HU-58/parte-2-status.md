# Parte 2 — Tabla `status` (plan)

Estado: pasos 1-7 hechos; revisión: requiere cambios solo en documentación (corregida salvo ADR-016:27, normativa: propuesta pendiente); esperando-aprobacion del cierre. (Histórico, antes: paso 5, antes: seed mínimo hecho — `prisma/seed/minimal.sql` con los 12 estados, `populate.ts` aparte, deploy y `global-setup` corren `prisma db seed`); pasos 1-4 hechos; SQL de la migración sin filas ni backfill (las filas de `status` vienen del seed/tests); falta que el usuario aplique la migración — plan aprobado 2026-12-07; paso 1 hecho (ADR-016 en propuesta, `docs/database` actualizada); paso 2 hecho (`schema.prisma`)

## Qué se pidió

Una tabla `status` (`name`, `scope`) que reemplaza los enums `QuoteStatus`, `QuoteRequestStatus` y `PreviewStatus`.
`scope`: `PREVIEW`, `QUOTE`, `QUOTE_REQUEST` (después `WORK_ORDERS`).

## Decisiones del desarrollador (2026-12-07)

- Dueño: **cada subsistema sus filas** (una sola tabla física; `quoting` las de `QUOTE` y `QUOTE_REQUEST`, `files` las de `PREVIEW`).
- Forma: **id entero + FK simple** (sin FK compuesta con scope: lo valida la aplicación).
- Los 4 CHECK que miran el estado **pasan a la aplicación** (se borran de la base).
- No hay datos que conservar: las bases se recrean.

## Lo que encontré

- Los enums solo se usan en `schema.prisma` (3 columnas: `file.preview_status`, `quote_request.status`, `quote.status`) y en 2 índices (`quote_status_idx`, `quote_request_status_idx`).
- En código: solo `FactoryActiveQuotationsAdapter` (`status: { in: ['DRAFT','QUOTED'] }`) y el helper de tests `quotation.factory.ts` (crea con `status: 'DRAFT'`). No existe todavía el subsistema `quoting` ni el de `files` con casos de uso.
- CHECK que referencian el estado (migración `20261205231826`): `ck_file_ready_has_derivatives`, `ck_quote_request_dismissed_status`, `ck_quote_issued_data`, `ck_quote_draft_dates`.
- La API sigue mostrando los mismos nombres (`DRAFT`, `READY`…): el contrato no cambia.
- Descriptivos a actualizar: `docs/database/cambios-bdd-sprint3.md` y `docs/database/der-sprint-3.md`.

## Diseño

```
status(id serial PK, name varchar(40), scope status_scope_enum, UNIQUE(scope, name))
```

- 12 filas, insertadas por la migración (son datos de referencia, no de prueba):
  - `QUOTE_REQUEST`: PENDING, IN_QUOTATION, CONCLUDED, DISMISSED
  - `QUOTE`: DRAFT, QUOTED, EXPIRED, AWARDED, PARTIALLY_AWARDED
  - `PREVIEW`: PROCESSING, READY, NO_PREVIEW
- `file.preview_status_id`, `quote_request.status_id`, `quote.status_id`: `INT NOT NULL` con FK a `status(id)`, sin `DEFAULT` (el estado inicial lo fija la entidad al crearse).
- Los ids no se fijan: el código busca por `(scope, name)`.
- `WORK_ORDERS` se agrega después con `ALTER TYPE … ADD VALUE`.
- El seed de la parte 3 **no** inserta estados: ya los trae la migración.

## Pasos (uno por vez, con corte)

| # | Paso | Archivos | Verificación |
| --- | --- | --- | --- |
| 1 | Documentación: borrador de ADR (dueño por scope de `status`) para tu revisión; actualizar `docs/database/cambios-bdd-sprint3.md` y `der-sprint-3.md` | `docs/decisiones/` (ADR nuevo, requiere tu OK), `docs/database/**` | relectura cruzada |
| 2 | Esquema: `model Status`, `enum StatusScope`, FK en `File`, `QuoteRequest`, `Quote`; se borran los 3 enums y sus `@default` | `backend/prisma/schema.prisma` | `prisma validate` |
| 3 | Migración: **la creás vos** (`make migrate-create name=status_table`); yo agrego el SQL manual (crear `status` + insertar las 12 filas, `ADD COLUMN … status_id` nullable, relleno por nombre, `NOT NULL`, borrar columnas viejas, enums y los 4 CHECK, recrear los índices); la aplicás vos (`make migrate-dev`) | migración nueva | migraciones al día |
| 4 | Código: `FactoryActiveQuotationsAdapter` consulta por relación (`status.name` + `scope = QUOTE`); regenerar cliente | `customers/infrastructure/acl/**` | `verificar.mjs --rapido` |
| 5 | Tests: `autor-tests` adapta `quotation.factory.ts` (busca el `status` por nombre) y lo que dependa | `backend/test/shared/**` | `--rapido` (compilan) |
| 6 | Verificación completa + docs descriptivas que cambien (`backend.md` si toca) | — | `verificar.mjs` |
| 7 | Revisión independiente y cierre | `revision.md`, `progreso.md` | veredicto del revisor |

## Riesgos

- Sin FK compuesta, la base acepta una cotización con un estado de otro scope: lo debe impedir la entidad cuando exista `quoting`.
- Sin los 4 CHECK, la base deja de impedir combinaciones inválidas (p. ej. `DRAFT` con fechas): las reglas pasan a las entidades de `quoting` y `files`, que todavía no existen. Queda anotado en `docs/database`.
- El ADR contradice la regla "cada subsistema escribe solo sus tablas" de ADR-014 en una tabla compartida: por eso se propone ADR y no se decide en el código.

## Lo que no se hace

- No se crea el subsistema `quoting` ni casos de uso de cotización.
- No se toca el contrato (los nombres de estado no cambian).
- No se edita ADR-014 ni documentación normativa sin tu autorización.
