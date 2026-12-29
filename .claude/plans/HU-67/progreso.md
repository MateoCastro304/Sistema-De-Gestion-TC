# Progreso — HU-67 Consultar Solicitudes de Cotización

Estado: esperando-usuario: ciclo de implementación y revisión técnica terminado; la HU sigue abierta (cotejo con Jira, cambios normativos, otras HU)
Plan aprobado: sí (2026-12-18)
Rama: feature/DTC-252-consult-quotation-requests-backend
HU: `docs/dominio/historias-de-usuario/sprint4/hu-67-consultar-solicitudes-de-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests de integración quedan reservados al autor-tests (hook guardia, G10).
-->

## Pasos

Plan por capa. Sin cambio de esquema (las tablas de historial ya están en `schema.prisma`).

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Dominio: política de ofertas vencidas (D-117, sin umbral) + spec | `core/domain/expired-offers-policy.ts` y su spec (junto a `document-policy.ts`) | `verificar.mjs --rapido` | ✅ | |
| 2 | Puertos y casos de uso: `assigneeId`, aviso por solicitud, desestimación e historial + specs con fakes; adaptadores Prisma de los dos lectores nuevos y su cableado en el módulo (ajuste aprobado 2026-12-18) | `core/domain/ports/{quote-request.repository,request-offers-reader,request-history-reader}`, `core/application/use-cases/{list,get}-quote-request*`, `persistence/in-memory/**`, `persistence/prisma/{prisma-request-offers,prisma-request-history}.reader.ts` + spec, `quoting.module.ts` y su spec | `verificar.mjs --rapido` | ✅ | |
| 3 | Persistencia: orden por fecha y número y filtro `assigneeId` en el repositorio Prisma | `persistence/prisma/prisma-quote-request.repository.ts` + spec | `verificar.mjs --rapido` | ✅ | |
| 4 | HTTP: DTO `assigneeId`, respuestas (resumen con aviso; detalle con `dismissal`, `history`, aviso) y controller | `http/dto/list-quote-requests.request.dto.ts`, `http/quote-request{,-list}.response.ts`, controller | `verificar.mjs --rapido` | ✅ | 2026-12-18 |
| 5 | Tests de integración (autor-tests, se muestran) | `backend/test/modules/quoting/{list,get}-quotation-request(s).int.spec.ts`, `backend/test/shared/factories/**` | `verificar.mjs --rapido` | ✅ | |
| 6 | Verificación completa | — | `verificar.mjs` | ✅ | |
| 7 | Documentación descriptiva | `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md` | relectura contra el código | ✅ | |
| 8 | Revisión (revisor-hu) | `.claude/plans/HU-67/revision.md` | veredicto | 🔄 (1.ª revisión: requiere cambios) | |
| 8 bis | Correcciones de la revisión (E-1, R-1, O-3 a O-6) | specs Prisma, comentarios, factory, `tests.md`, `backend.md` | `verificar.mjs` completo | ✅ | |
| 9 | Cierre del ciclo de implementación y revisión técnica (la HU NO se da por cerrada ni lista para merge) | `tests.md`, `progreso.md` | — | ✅ | |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-17 — "Salteá el cotejo con Jira, seguí solo con la HU de docs/ y anotalo como pendiente en progreso.md"
- 2026-12-18 — Respuestas a las dudas de especificación:
  1. `dismissal` sin `deletedQuotationCodes` (el esquema y D-127 mandan sobre D-103).
  2. Ids: la decisión inicial (`Integer`) quedó **reemplazada** por la confirmación posterior de este mismo día (ver abajo): `String` en `manager.factoryId`, `manager.id` y `factory.id` por D-79.
  3. Sin endpoint de modificación (D-119, DOC-48). No se define respuesta para la ruta inexistente.
  4. D-117: una `QUOTED` con `expiresAt` pasado cuenta como vencida para `expiredOffersWarning`. El control diario sigue siendo quien persiste `EXPIRED`.
  5. `search`: parcial, sin mayúsculas ni tildes, sobre código (`COT-12`, `123`), encargado (nombre y apellido juntos o separados), fábrica, N.º de pedido y descripción. Vacío o solo espacios: se ignora.
  6. `assigneeId` de un usuario que no es EC: lista vacía, sin error.
  7. `details` con el formato de los ejemplos existentes (`page`, `employeeId`).
  8. Escenario 18 de la HU: aceptado. Escenario 19: el Product Owner elimina el umbral de 5 días (difiere de D-100 y del contrato L3540-3545: **requiere cambio normativo, lo autoriza el desarrollador**).
  9. Los escenarios de presentación no suman nada al backend.

- 2026-12-18 — Aclaraciones al plan (aprobadas luego):
  - Ids: el análisis del contrato concluyó que lo coherente es **mantener texto** (D-79); aprobado en las confirmaciones de abajo.
  - Historial: su escritura queda **fuera** de esta HU; la HU solo consulta (ver "Fuera de alcance").
  - Mensajes: aprobados `assigneeId` («Debe ser un número entero mayor o igual a 1.»), `requestId` («Debe ser un número entero válido.») y `search` («Valor inválido»).
  - Aviso: el backend lo devuelve igual a ERP y EC; mostrarlo solo al EC es del cliente (ver "Visibilidad del aviso").

- 2026-12-18 — Confirmaciones del desarrollador:
  - Ids: se mantiene `String` en `manager.factoryId`, `manager.id` y `factory.id`; `Integer` en los ids de la solicitud y en `assignee.id`. DOC-37 queda como inconsistencia independiente del cuerpo del POST. No se modifica el POST ni las respuestas existentes.
  - Historial: cada HU dueña de una operación registra su cambio de historial. Para HU-13 y HU-14 se registran los ajustes de adaptación pendientes (ver abajo). HU-67 solo consulta.

- 2026-12-18 — Decisiones tras la revisión técnica:
  - **C-2 (`reason` nulo), opción A:** se mantiene `''` y no hay test específico. El contrato exige `reason` String no nulo (L3530) y el alta de la desestimación un motivo no vacío (L3963): una fila sin motivo sería un dato inconsistente (anotado en `get-quote-request.use-case.ts`).
  - **R-2 (desempate del historial), opción A:** instante ascendente; a igual instante, la solicitud antes que la cotización; luego `id` ascendente dentro de cada nivel. El lector ya lo hacía de hecho (consultas ordenadas por `changedAt`, `id` y `sort` estable); ahora está explícito en el código. **Limitación para HU-23:** un evento que necesite reflejar otra secuencia causal (por ejemplo, la cotización adjudicada antes de que la solicitud pase a `CONCLUDED`) debe registrarse con instantes distintos.
  - **C-1 (escenario 38), no verificado:** no hay medición ni `EXPLAIN` que pruebe el límite de 3 segundos. La resolución del encargado y la fábrica elemento por elemento en el listado es un posible punto de mejora.

## Decisiones de diseño (paso 2)

- **`RequestOffersReader` es un puerto independiente**, no un método más de `QuotationListReader`: agregarlo a ese puerto habría roto la compilación de `PrismaQuotationListReader` fuera del paso, y su única función (estado y vencimiento de las cotizaciones de varias solicitudes, en una consulta) es distinta a la de listar cotizaciones.
- **`dismissal: null` si falta el registro de historial.** Si la solicitud está `DISMISSED` pero no hay un cambio hecho por un usuario a `DISMISSED` en el historial de la solicitud, `dismissal` es `null` y no un error: hasta que HU-62 escriba el historial, una solicitud desestimada puede no tenerlo.
- Orden de los pasos 2 a 4 ajustado el 2026-12-18 (alternativa A) para que el módulo cierre cableado y en verde.

## Fuera de alcance (consta aquí)

- **Escritura del historial de estados** (`quote_request_status_change`, `quote_status_change`): esta HU solo lo lee. Quién lo escribe, según el contrato (sección 4, "Qué se registra") y la HU: alta de la solicitud (HU-13, Sprint 3), creación, emisión y baja de borradores de cotización (HU-14, Sprint 3), vencimiento con actor `SYSTEM` (HU-22), desestimación (HU-62), adjudicación (HU-23). **Decidido:** cada HU registra el cambio de su operación; HU-13 y HU-14 quedan con un **ajuste de adaptación pendiente** (alta de la solicitud con su fila `NULL → PENDING`; creación, emisión y baja de borradores con sus filas de cotización y los cambios de estado de la solicitud). Ninguna de las dos lo declara hoy. Hasta entonces `history` sale vacío con datos reales.

## Visibilidad del aviso

`expiredOffersWarning` es un Boolean no nulo y el contrato no manda que el backend lo oculte (L3546-3547 y L3883: lo muestra el cliente solo al EC). Se resuelve en el frontend por rol de sesión. El backend lo devuelve igual a ambos roles (escenario 59) y no es un dato sensible: el ERP ve de todos modos los estados de las cotizaciones.

## Pendientes abiertos al terminar el ciclo (2026-12-18)

- **Cambios normativos del aviso y de `dismissal`:** contrato §3.11 / D-100 / P-14 / P-16 (el umbral de 5 días y `EXPIRED`, frente a D-117 y la decisión del Product Owner) y D-103 superado por D-127. Sin proponerse ni aplicarse; los autoriza el desarrollador.
- **Escritura del historial de otras HU:** HU-13, HU-14, HU-22, HU-62 y HU-23 (ver abajo). Hasta entonces el `history` real puede venir vacío y el `dismissal` en `null`.
- **Cotejo directo con Jira de DTC-252:** PENDIENTE.
- **Ids:** texto en `manager.factoryId`, `manager.id` y `factory.id` (D-79) frente al `Integer` del esquema del contrato (L3475 y L3482); inconsistencia abierta, DOC-37 aparte.
- **Escenario 33:** el test espera una sola fila de `history`; cuando HU-14 escriba la vuelta a `PENDING` (contrato L4766-4767) habrá que actualizarlo.
- **Escenario 38:** sin evidencia de rendimiento (C-1).

## Pendientes

- **Ajustes de adaptación de HU-13 y HU-14** (escribir el historial en el alta, la creación, la emisión y la baja). Hasta implementarlos, `history` puede aparecer vacío con datos reales. Falta que el desarrollador los cargue donde corresponda (no se editan documentos normativos desde acá).

- Reintento 2026-12-18 del cotejo con Jira: el sitio accesible (`vittoclub.atlassian.net`) sigue respondiendo «Issue DTC-252 not found» y el conector Rovo no tiene sitios concedidos. Sigue bloqueado.
- Cotejo con Jira (DTC-252) PENDIENTE: no se pudo hacer, el conector de Atlassian no ve la tarea. El desarrollador decidió saltearlo y seguir solo con la HU de `docs/`. Hay que cotejar antes de cerrar la HU.

## Bitácora

- 2026-12-18 — Integración de `develop` (decisión A del desarrollador): `git fetch` y `git merge --ff-only origin/develop` (la rama no tenía commits propios): `253b4a5` → `09e36c5`. Sin conflictos. Trae SWC en el backend, frontend de HU-23 y HU-14.2, ADR-024 y guía de almacenamiento. Nada en `backend/src`, `prisma` ni el contrato. `verificar.mjs --rapido` en verde (tsc, tsc tests, 1515 unitarios, fronteras). El contenedor `backend` sigue con el `node_modules` anterior (sin `@swc/*`): el desarrollador debe reconstruirlo (`make dev-up`) antes de que corra `start:dev` con el builder nuevo. Al llegar al paso 7, `backend.md` y `pruebas-backend.md` se editan sobre la versión integrada.

- 2026-12-18 — Cotejo con Jira (DTC-252) **contra el texto pegado por el desarrollador** (no leído de Jira; el acceso sigue bloqueado). Título, historia (Como / Quiero / Para) y los 21 escenarios coinciden con la HU de `docs/`. Única diferencia, de redacción: escenario 21, Jira dice «acceder a las solicitudes» y la HU «acceder a la consulta de solicitudes» (no cambia el criterio). **No verificado:** el sprint (el texto pegado no lo trae) ni cambios posteriores en Jira. **DTC-252 sigue PENDIENTE** por el acceso a Jira: no se cierra la dependencia y hay que cotejar contra Jira antes de cerrar la HU.

- 2026-12-18 — Plan aprobado por el desarrollador. Condiciones: no tocar contrato, ADR ni normativos sin su aprobación; no escribir historial (HU-13 y HU-14 siguen fuera); DTC-252 sigue pendiente; sin migraciones, cambios de esquema, operaciones de base ni integraciones externas sin autorización explícita; cada bloque se cierra con archivos, diff completo, verificaciones y estado de Git; no se cierra la HU ni se hace merge.
- 2026-12-18 — Paso 1 hecho: `expired-offers-policy.ts` y su spec (15 casos); `verificar.mjs --rapido` en verde (1530 unitarios). Autor-tests lanzado en segundo plano.
- 2026-12-18 — El autor-tests terminó: 27 `it` en `list-quotation-requests.int.spec.ts` (15) y `get-quotation-request.int.spec.ts` (12, nuevo), más `quotation-history.factory.ts`. No corrieron (integración en el paso 6). Se muestran en el paso 5.
- 2026-12-18 — Paso 2 aprobado y hecho en el código, pero **frenado antes del corte**: `quoting.module.spec.ts` (resuelve el módulo con la inyección real) falla porque `ListQuoteRequests` y `GetQuoteRequest` piden dos puertos nuevos (`RequestOffersReader`, `RequestHistoryReader`) que todavía no tienen adaptador Prisma ni proveedor (pasos 3 y 4). Se propone ajustar el orden de los pasos; se espera la decisión del desarrollador. Además: el autor-tests ajustó `get-quotation-request.int.spec.ts` (category de los cuatro grupos y `DELETE /quotations/{id}` real).
- 2026-12-18 — Paso 2 cerrado (alternativa A): suma `PrismaRequestOffersReader`, `PrismaRequestHistoryReader` (con spec) y sus proveedores en `quoting.module.ts`. `verificar.mjs --rapido` en verde (1545 unitarios).
- 2026-12-18 — Paso 3 hecho: `prisma-quote-request.repository.ts` ordena por `request_date` y `number` descendentes y filtra por `assigneeId` (combinado con la búsqueda con AND; un id que no entra en la columna responde vacío sin consultar); 5 unitarios nuevos sobre el SQL generado. `verificar.mjs --rapido` en verde (1551 unitarios).
- 2026-12-18 — Paso 4 hecho: DTO con `assigneeId`, resumen con `expiredOffersWarning`, detalle con `dismissal`, `history` y aviso (mapper nuevo `quote-request-detail.response.ts`: el recurso base y el POST no se tocaron). `prettier --write` sobre los archivos de `src` del subsistema creados o tocados en la HU. Los tests de integración (autor-tests) siguen con formato pendiente; se resuelve en el paso 6. `verificar.mjs --rapido` en verde (1564 unitarios).
- 2026-12-18 — Paso 7 hecho: docs descriptivas actualizadas (`docs/arquitectura/backend.md`: fila de `quoting`; `docs/testing/pruebas-backend.md`: specs de la consulta; `backend/test/README.md`: factory de historial). Quedan explícitos: el historial lo escriben otras HU (el `history` real puede venir vacío), la fragilidad del escenario 33 (en `tests.md`) y DTC-252 pendiente. Sin cambios normativos.
- 2026-12-18 — Paso 9 hecho (alcance limitado): desempate del historial explícito, C-2/R-2/C-1 documentados, `tests.md` con conteo final. Terminó el ciclo de implementación y revisión técnica; la HU **no** se da por cerrada ni lista para merge.
- 2026-12-18 — Paso 8 bis hecho: se borraron los dos specs que simulaban Prisma (`prisma-request-history.reader.spec.ts` y el `describe` de SQL del repositorio; queda el `it.each` del id fuera de rango); se restauraron los comentarios que se habían borrado sin relación con la HU (repositorio Prisma, DTO, módulo y su spec, controller, fakes, repositorio en memoria, casos de uso y los del factory de historial); el factory recuperó sus comentarios y el formato; `tests.md` y el nombre del test de orden actualizados; «descarte» pasó a «desestimación» en `backend.md`. `verificar.mjs` completo en verde (unitarios 1558, integración 742/742; una corrida intermedia falló por timeout de un hook en `list-employees`, fuera de la HU, y no se repitió). Pendiente de decisión: C-2 (`reason` nulo) y R-2 (desempate del historial).
- 2026-12-18 — Paso 6 hecho: `prettier --write` sobre los 3 archivos de integración (solo formato, sin cambios de valores) y sobre `quote-request-detail.response.ts` (una línea en blanco sobrante; `format:check` la marcó). `verificar.mjs` completo en verde: tsc código y tests, lint, format, unitarios 1564/1564, integración 742/742 (los dos archivos de la HU: 62 casos, todos pasan), fronteras. Ningún test falló por el código ni por una expectativa. La fragilidad del escenario 33 sigue documentada en `tests.md`.
- 2026-12-18 — Paso 5 hecho (revisión sin correr): los tests de integración del autor-tests cubren todas las filas de nivel I y compilan (`verificar.mjs --rapido` en verde). Sin contradicciones con el contrato. Fragilidad anotada en `tests.md` (escenario 33 y el ajuste de HU-14). No se ejecutaron ni se formatearon.
- 2026-12-17 — Cotejo con Jira salteado por decisión del desarrollador (pendiente). El analista-spec escribió `escenarios-back.md` (52 escenarios) y devolvió 8 dudas; se presentan al desarrollador.
- 2026-12-17 — Arranque: HU y contrato resueltos, rama correcta. Cotejo con Jira bloqueado: el único sitio accesible (`vittoclub.atlassian.net`) responde "Issue DTC-252 not found" y no tiene el proyecto `DTC`; el conector Rovo no tiene el sitio concedido.
