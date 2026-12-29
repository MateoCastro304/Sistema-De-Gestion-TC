# Revisión — HU-23 Registrar Orden de Compra (backend)

Escrito por: revisor-hu · 2026-12-23 (segunda vuelta)
Archivos revisados: los puntos ❌ de la primera vuelta y el diff del árbol de trabajo contra `HEAD` (las
correcciones): `backend/src/subsystems/quoting/**`, `backend/src/subsystems/work-orders/**`,
`backend/prisma/seed/minimal.sql`, `backend/test/**`, `docs/arquitectura/backend.md`,
`docs/testing/pruebas-backend.md` y el plan de la HU.

Rutas abreviadas: `Q/` = `backend/src/subsystems/quoting/`, `WO/` = `backend/src/subsystems/work-orders/`,
`I-PO` = `backend/test/modules/quoting/purchase-order.int.spec.ts`,
`I-DOC` = `backend/test/modules/quoting/purchase-order-documents.int.spec.ts`,
`DTO.spec` = `Q/infrastructure/http/dto/register-purchase-order.request.dto.spec.ts`.

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Fronteras y propiedad del dato (ADR-014) | ✅ | `fronteras.mjs --todo`: sin violaciones nuevas en 486 archivos. Las correcciones no agregan accesos a otro subsistema: `QuotationHeaderReader` es de `quoting` |
| 2 | `rules/backend.md` (agregado, transiciones, `create`/`reconstruct`, errores, DTO, controller) | ✅ | 2.1: `quotation-not-quoted.error.ts:4` y `quotation-expired.error.ts:4` extienden `ConflictError`. 2.2: el total sale de `Quotation.agreedTotalAmount()` con `Money` (`quotation.entity.ts:367-371`, usado en `get-quotation-detail.use-case.ts:175`) |
| 3 | Contrato: status, `code`, `details`, forma, orden de los chequeos, rechazo sin escritura | ❌ aplazado | Corregidos 3.3, 3.4 y 3.5. Siguen abiertos 3.1 y 3.2, aplazados por el desarrollador: abajo |
| 4 | Máquina de estados: transiciones ilegales rechazadas por la entidad | ✅ | `Quotation.award` y `assertAwardable` (`quotation.entity.ts:300-346`); estado inicial O1/O1b en `WorkOrderStatus.initial` |
| 5 | Tests (`rules/backend-tests.md`): falsos positivos, redundancia, límites, 70/30 | ✅ | Corregidos 5.1 a 5.4: abajo. I-PO tiene 5 `describe` e I-DOC 4, con hasta 5 `it` cada uno. Conteo real, por caso ejecutado y contado a mano: 136 U / 67 I (67/33) |
| 6 | Cada escenario de `escenarios.md` está en `tests.md`, ninguno borrado ni reescrito | ❌ | 6.1, abajo. `escenarios.md` no se modificó |
| 7 | Ningún desvío nuevo ni entrada nueva en la línea base | ✅ | 7.1: `purchase-order-prisma.mapper.ts` y `work-order-prisma.mapper.ts`, usados por sus repositorios. La línea base no cambió |
| 8 | Esquema: migración nueva, sin editar las versionadas | ➖ | `schema.prisma` y `migrations/` sin cambios. Los estados `WORK_ORDER` van en `minimal.sql` |
| 9 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | 9.1: `docs/arquitectura/backend.md:382` describe `issues` y `details`. Sin cambios en `docs/dominio/`, `docs/decisiones/` ni `docs/api-contract/` |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

## Detalle de los ❌

### 6. Escenarios

- **6.1 `tests.md` sigue ubicando escenarios en tests que no existen.** Lo de la primera vuelta (3, 4, 6a, 6b y 22)
  está corregido. Pero al sacar de integración las reglas repetidas (5.3) no se actualizaron sus filas, que siguen
  como nivel I en `I-PO` o `I-DOC`:

  | Fila de `tests.md` | Dice | Dónde está hoy |
  | --- | --- | --- |
  | `:23` (2a-2d) | I-PO, los cuatro estados | I-PO solo `PARTIALLY_AWARDED` (`:368`); los cuatro, en `quotation.entity.spec.ts` |
  | `:38` (7b) | I-PO, `items` ausente | `DTO.spec:96-101` |
  | `:47` (11d) | I-PO, precio ausente o no numérico | `DTO.spec:80-94`, solo no numérico |
  | `:56` (14e-14f) | I-PO, largos y `type` ausente o inválido | largos en `DTO.spec:72-78`; `type` inválido en `I-PO:560`; `type` ausente, en ninguno |
  | `:58` (15b) | I-PO, fecha posterior | `purchase-order.vo.spec.ts` |
  | `:59` (15c-15d) | I-PO, fecha igual a la emisión y a hoy | `purchase-order.vo.spec.ts` |
  | `:62` (16c) | I-DOC, 52428800 bytes | `purchase-order-document-policy.spec.ts` |
  | `:63` (16d) | I-DOC, cuatro casos | I-DOC solo `mimeType` (`:201`); el resto en `purchase-order-document-policy.spec.ts` |
  | `:66` (17b) | I-PO, vence hoy | `quotation.entity.spec.ts` |

  `DTO.spec` y `purchase-order-document-policy.spec.ts` no figuran en `tests.md`. Además, dos variantes se quedaron
  sin test en ningún nivel: `type` ausente (14f) y `agreedUnitPrice` ausente (11d). Alcanza con dos casos en
  `DTO.spec`. Regla: `.claude/rules/backend-tests.md`, "Límites" ("Un escenario que ya cubre otro spec se cita en
  el plan").

### 3. Contrato: abiertos por decisión del desarrollador (`progreso.md:45` y `:62`)

No se piden en esta vuelta, pero el contrato sigue sin cumplirse en estos dos puntos.

- **3.1 Un pedido rechazado escribe.** `Q/infrastructure/acl/files-purchase-order-documents.adapter.ts:52-55`
  confirma el archivo antes de mirar su tipo. Contrato: `API_CONTRACT_SPRINT_4.md:6894-6896`; regla:
  `.claude/rules/backend.md`, "Un pedido rechazado no escribe nada". Falla `I-DOC:251-282`, caso "no es un documento
  de orden de compra".
- **3.2 XLSX con otra categoría y otro estado.** El contrato pide `category: OTHER` (`:6854`) y `NO_PREVIEW` al
  confirmar (`:6887`); según `progreso.md:62` responde `THREE_D` y `PROCESSING`. Fallan `I-DOC:105` e `I-DOC:217`.

## Puntos de la primera vuelta corregidos

- **3.3** `PurchaseOrder.isRealDate` rechaza una fecha inexistente (`purchase-order.vo.ts:56` y `:108-111`), con test
  de `2026-11-31`.
- **3.4** El pedido de subida valida 404, después el archivo y después el estado
  (`request-purchase-order-document.use-case.ts:37-43`).
- **3.5** El `message` de `QUOTATION_EXPIRED` es el del contrato (`:7148`), con el código de la cotización.
- **5.1** El test del rollback hace fallar el cierre de la solicitud, la última escritura, y comprueba que no quede
  nada de lo anterior (`I-PO:631-650`).
- **5.2** `details` completo en `I-PO:552-556`, `I-PO:568` e `I-DOC:207-209`. En los dos últimos el texto queda abierto
  porque el contrato no lo define.
- **5.3** Las variantes repetidas salieron de integración; queda un caso por regla.
- **5.4** El spec prueba el orden 404 → 400 → 409 (`request-purchase-order-document.use-case.spec.ts:88-96`).

## Observaciones (no cuentan como ❌)

- La verificación completa no está en verde: `progreso.md:37` registra 3 tests en rojo, los de 3.1 y 3.2.
- El comentario final de `I-DOC` (`:374`) todavía da por pendiente el escenario 6d, que ya se prueba en `I-PO:444-450`.
- `Quotation.award` (`quotation.entity.ts:326-328`) repite la suma de `agreedTotalAmount()`: puede llamarla.
- `agreedUnitPrice` no tiene tope y la columna es `Decimal(12, 2)`: un precio de más de diez cifras enteras no entra.
  El contrato no define un máximo.

**Veredicto:** requiere cambios: 1 punto (6). El 3 queda abierto solo por 3.1 y 3.2, aplazados por el desarrollador.
