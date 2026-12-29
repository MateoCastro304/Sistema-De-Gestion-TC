# ADR-016 — Tabla `status`: los estados como datos

**Fecha:** 2026-12  
**Estado:** Propuesta  
**Responsables de la decisión:** Equipo técnico

---

## Contexto y problema

Los estados de las entidades (cotización, solicitud de cotización, vista previa de un archivo) son hoy tres *enums* de la base: `quote_status_enum`, `quote_request_status_enum` y `preview_status_enum` ([cambios de la base del Sprint 3](../database/cambios-bdd-sprint3.md#3-enums)). Cada estado nuevo exige `ALTER TYPE … ADD VALUE`, y las órdenes de trabajo van a sumar los suyos. Se pidió un solo lugar donde vivan todos los estados.

[ADR-014](014-subsistemas.md) fija que cada subsistema escribe solo sus tablas. Una tabla de estados compartida por `quoting`, `files` y `work-orders` no tiene un único dueño natural.

## Decisión

**Una tabla `status` con una fila por estado.**

| Columna | Tipo | Notas |
| --- | --- | --- |
| `id` | `INTEGER` autoincremental | PK. El código no lo fija: busca por `(scope, name)` |
| `name` | `VARCHAR(40)` | El código actual del estado (`DRAFT`, `READY`…). Es lo que la API informa: el contrato no cambia |
| `scope` | `status_scope_enum` | `QUOTE_REQUEST`, `QUOTE`, `PREVIEW`, `WORK_ORDER` (Sprint 4) |

- `UNIQUE (scope, name)`.
- Las tablas que tenían una columna de estado la reemplazan por una FK simple a `status(id)`: `file.preview_status_id`, `quote_request.status_id`, `quote.status_id` y, desde el Sprint 4, `work_order.status_id`. Las tablas de historial de estados (`quote_request_status_change`, `quote_status_change` y `work_order_status_change`) tienen además `from_status_id` y `to_status_id`, también FK simples. Sin `DEFAULT`: el estado inicial lo fija la entidad al crearse.
- **Dueño: cada subsistema, las filas de su `scope`.** `quoting` las de `QUOTE_REQUEST` y `QUOTE`; `files`, las de `PREVIEW`; `work-orders`, las de `WORK_ORDER`. La tabla es única, pero ningún subsistema escribe filas de otro. Las filas son datos de referencia y las carga el seed mínimo (`backend/prisma/seed/minimal.sql`, `npx prisma db seed`), que corre en el deploy, en desarrollo y en los tests de integración; la migración no inserta filas.
- **Sin FK compuesta con el `scope`:** que una cotización use solo estados de scope `QUOTE` lo valida la aplicación (la entidad y la API), no la base. Vale también para las columnas de los historiales de estado.
- **Estados de `WORK_ORDER`** (Sprint 4): `PENDING_MATERIAL_PURCHASE`, `MATERIAL_ORDERED`, `PENDING_CONSTRUCTION`, `IN_CONSTRUCTION`, `FINISHED`, `DELIVERED`, `INVOICED` y `CANCELLED`. La marca de demora de una OT no es un estado: es la columna `work_order.delayed_at`.
- **Los CHECK que miraban el estado pasan a la aplicación:** `ck_file_ready_has_derivatives`, `ck_quote_request_dismissed_status`, `ck_quote_issued_data` y `ck_quote_draft_dates`. Una restricción no puede consultar otra tabla; las reglas viven ahora en las entidades `File`, `QuoteRequest` y `Quote`.

## Consecuencias

- Un estado nuevo es una fila (más un valor de `scope` si es de un área nueva), sin tocar los tipos.
- La base deja de impedir combinaciones inválidas de estado y fechas o claves: la garantía es de la aplicación, y las pruebas de las entidades tienen que cubrirlas.
- Con los historiales, diez columnas apuntan a `status` sin que la base compruebe su `scope`. Se acepta: un estado de otro `scope` solo puede entrar por un defecto de la entidad o de la API, y las pruebas lo cubren.
- Una tabla compartida excepciona la regla "cada subsistema escribe solo sus tablas" de ADR-014, acotada por `scope`.
- Consultar por estado exige unir con `status` (o filtrar por relación en Prisma).

## Referencias y pendientes

- [ADR-014](014-subsistemas.md), [cambios de la base del Sprint 3](../database/cambios-bdd-sprint3.md), [cambios de la base del Sprint 4](../database/cambios-bdd-sprint4.md), [máquinas de estado](../dominio/06-maquinas-de-estado.md).
- Pendiente: reflejar la excepción en la tabla de propiedad del dato de ADR-014 cuando esta propuesta se acepte.
