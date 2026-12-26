# ADR-026 — Orden de los chequeos de un pedido: el 400 de contenido que depende del recurso va antes del 409

**Fecha:** 2026-12  
**Estado:** Propuesta  
**Responsables de la decisión:** Equipo técnico

---

## Contexto y problema

[`docs/arquitectura/backend.md`](../arquitectura/backend.md) (sección "Errores") y `.claude/rules/backend.md` fijan el orden de los chequeos de un pedido:

> 401 → 400 de forma → 403 → 404 → 409/422 → 400 de contenido. Un pedido rechazado no escribe nada.

El "400 de contenido" es una validación del cuerpo que **no se puede hacer sin leer el recurso**. Con esta regla se responde siempre después de los 409 y 422 de estado.

`POST /quotations/{quotationId}/purchase-order` ([contrato vigente](../api-contract/API_CONTRACT_SPRINT_4.md), §3.16, HU-23) tiene validaciones de este tipo:

| Validación del cuerpo | Qué necesita de la cotización |
| --- | --- |
| `date` entre la emisión y hoy | `quotedAt` |
| cada `itemId` | que sea un ítem de primer nivel de esa cotización |
| `agreedUnitPrice` y `notes` obligatorias | el `unitPrice` cotizado del ítem |
| `documentId` | que sea un documento subido y confirmado para esa cotización |

Y tiene dos 409 de estado: `QUOTATION_NOT_QUOTED` y `QUOTATION_EXPIRED`. El contrato no define cuál se responde primero cuando el pedido tiene los dos tipos de error. Con la regla actual, un pedido con una fecha futura sobre una cotización vencida respondería `409 QUOTATION_EXPIRED` y escondería el error de la fecha.

Hay además un factor de concurrencia: dos registros simultáneos sobre la misma cotización tienen que dar un solo ganador (`409 QUOTATION_NOT_QUOTED` para el segundo). Eso lo garantiza una escritura condicional del estado, no el chequeo previo.

## Alternativas consideradas

- **A. Mantener la regla tal cual** (409/422 antes del 400 de contenido). El pedido con errores de contenido sobre una cotización vencida responde 409 y el usuario no ve qué corregir hasta que el 409 se resuelve.
- **B. Excepción acotada:** el 400 de contenido que depende de leer el recurso va después del 404 y antes de los 409/422 de estado.

## Decisión

Se propone la alternativa **B**, acotada a los endpoints cuyo cuerpo solo se puede validar contra el recurso. Hoy es uno: el registro de la orden de compra. El orden queda:

> 401 → 403 → 400 de forma (pipe y parámetros de la ruta) → 404 → **400 de contenido que depende del recurso** → 409 de estado (`QUOTATION_NOT_QUOTED`) → 409 de vigencia (`QUOTATION_EXPIRED`)

- La regla general no cambia: para el resto de los endpoints sigue siendo 401 → 400 de forma → 403 → 404 → 409/422 → 400 de contenido.
- La excepción es solo para validaciones que **requieren leer la entidad** que después se chequea por estado. Una validación de contenido que no necesita el recurso se hace antes, como validación de forma.
- Un pedido rechazado no escribe nada, igual que antes.
- Los 409 de estado quedan junto a la escritura condicional que cierra la carrera entre dos pedidos simultáneos.

Esta propuesta formaliza lo decidido por el desarrollador en la duda 10 de HU-23 (`.claude/plans/HU-23/progreso.md`), que es lo que el código implementa hoy.

## Consecuencias

- El usuario ve primero lo que puede corregir (datos del formulario) y después el estado de la cotización, que no puede cambiar por sí mismo.
- Un pedido con datos inválidos sobre una cotización vencida responde 400 y no 409. El frontend tiene que tenerlo en cuenta: el 409 puede aparecer recién cuando los datos ya son válidos.
- El 400 de contenido exige cargar el recurso antes de rechazar, así que el 404 y el 400 comparten una lectura.
- Hay dos órdenes en el backend. Los casos de uso que lo aplican lo dicen en su documentación, y las pruebas de integración cubren la combinación (dato inválido más estado inválido).

## Referencias y pendientes

- [`docs/arquitectura/backend.md`](../arquitectura/backend.md), sección "Errores" · `.claude/rules/backend.md`, sección "Errores".
- [ADR-014](014-subsistemas.md) · HU-23 y su duda 10.
- El contrato vigente no define el orden de las validaciones de §3.16: queda propuesto agregarlo.
- Pendiente cuando se acepte: actualizar el orden de los chequeos en `docs/arquitectura/backend.md` y en `.claude/rules/backend.md`.
- Pendiente: confirmar que el número 026 no choque con ADR de otras ramas (en `origin` existe el 017 y faltan del 018 al 023).
