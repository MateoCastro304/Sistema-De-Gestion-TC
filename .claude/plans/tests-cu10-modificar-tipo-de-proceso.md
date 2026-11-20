# Plan de tests — CU-10 Modificar Tipo de Proceso (HU-10)

Contrato: `docs/api-contract/API_CONTRACT_SPRINT_2.md` §3.4 (`PATCH /process-types/{processTypeId}`, `GET .../history`).
Autor del cambio: el usuario de la sesión (`@CurrentUser()`).

## Escenario → test

| # | Escenario | Nivel | Test |
| - | --------- | ----- | ---- |
| 1 | `{ hourlyRateUsd, exchangeRate }` mantiene los pesos, guarda dólares y tipo de cambio, devuelve el recurso con `updatedAt` nuevo | Unitario | `process-type.entity.spec.ts` › `modify` (valores resultantes y `priceChange` con anterior/nuevo/tipo de cambio) |
| 1 | Extremo a extremo: 200, fila actualizada, **+1 registro de historial** con anterior 1.13, nuevo 1.12, tipo de cambio 1390 y el autor | Integración | `technical-catalog/process-type/process-types.int.spec.ts` › cambia el precio y registra el historial |
| 2 | Ambos precios cambian → **un solo** registro | Unitario | `process-type.entity.spec.ts` (un `priceChange`); integración: lo cubre el caso anterior con el historial vía `GET` |
| 3 | Las cotizaciones ya cargadas no cambian (RN17) | — | Sin test: no existen cotizaciones (CU-14, otro sprint); el PATCH solo escribe en `process_type` y su historial |
| 4 | Historial: más reciente primero, sin escritura | — | Ya cubierto por `get-process-type.int.spec.ts`; el PATCH solo se verifica leyendo ese endpoint |
| 5 | Nombre de **otro** tipo → `409 PROCESS_TYPE_NAME_TAKEN`, el propio nombre no choca | Unitario | `modify-process-type.use-case.spec.ts` (excluye el propio id) |
| 5 | `409` con `details` sobre `name`, base intacta | Integración | un caso |
| 5 | Precio inválido / precio sin `exchangeRate` → `400 VALIDATION_ERROR` por campo | Unitario | `process-type.entity.spec.ts` (mensajes) |
| 5 | `400` extremo a extremo, base intacta | Integración | un caso (precio sin `exchangeRate`) |
| 6 | Sin cambios → 200, mismo `updatedAt`, sin historial, sin escribir | Unitario | `process-type.entity.spec.ts` (`changed: false`) y `modify-process-type.use-case.spec.ts` (no llama a la escritura) |
| 6 | Idem extremo a extremo | Integración | un caso (mismo cuerpo que lo guardado) |
| 6 | `{}` → `400` "Enviá al menos un campo para modificar." | Unitario | `process-type.entity.spec.ts`; integración: un caso |
| 7 | 403 por rol | Integración | Cubiertos por `test/modules/identity/authorization.int.spec.ts`: sin sesión → `401 UNAUTHENTICATED` en las cinco rutas de tipos de proceso y tipo de cambio, y la matriz de roles (solo AT y EC; JT, ER, ERP y AS → `403 FORBIDDEN`, y un `403` en escritura no cambia nada) |
| 8 | Solo nombre o descripción: `updatedAt` cambia, sin historial; `""` o `null` borra la descripción | Unitario | `process-type.entity.spec.ts` |
| 8 | Extremo a extremo (`it.each` nombre / descripción) | Integración | historial sigue en 0 |
| 9 | `404 PROCESS_TYPE_NOT_FOUND` | Unitario | `modify-process-type.use-case.spec.ts`; integración: un caso |
| 9 | `400 INVALID_PATH_PARAMETER` | — | Ya cubierto por `parse-integer-path.pipe.spec.ts` y por el GET; el PATCH usa el mismo pipe |
| D-52 | `exchangeRate` sin cambio de precio se ignora | Unitario | `process-type.entity.spec.ts`; integración: un caso (el `exchangeRate` guardado no cambia) |
| — | Sin sesión → `401 UNAUTHENTICATED`, nada se escribe | Integración | `process-types.int.spec.ts` › PATCH › autor del cambio |
| — | Usuario de la sesión dado de baja → `401`, ni el tipo ni el historial cambian | Integración | `process-types.int.spec.ts` › PATCH › autor del cambio. La reversión conjunta del `UPDATE` y el `INSERT` la prueba `test/modules/shared/transaction-manager.int.spec.ts` |
| — | Carrera entre dos PATCH: el `UPDATE` condicional no escribe → reintenta | Unitario | `modify-process-type.use-case.spec.ts` (fake que devuelve `false` una vez) |

## Respuestas textuales del contrato

- `200`: recurso tipo de proceso (claves exactas, §3.4).
- `400 VALIDATION_ERROR`: "Los datos enviados no son válidos.", `details` por campo; precio sin tipo de cambio → `exchangeRate`: "Ingresá un tipo de cambio mayor a 0, con hasta dos decimales". Cuerpo vacío: message "Enviá al menos un campo para modificar.".
- `401`: `code: UNAUTHENTICATED` (sin sesión o sesión inválida; lo emite el guard de `identity`).
- `404 PROCESS_TYPE_NOT_FOUND`: "No se encontró el tipo de proceso solicitado."
- `409 PROCESS_TYPE_NAME_TAKEN`: "Ya existe un tipo de proceso con ese nombre", `details[{ field: "name" }]`.

## Conteo 70/30 (CU-10)

Previsto: unitarias ≈ 20 (entidad ≈ 12, caso de uso ≈ 6, errores) frente a integración ≈ 9. Es una referencia, no un umbral.

## Estado

- Conteo real: unitarias 20 (entidad `modify` 13, caso de uso 8, menos solapes) frente a integración 12 (`technical-catalog/process-type/process-types.int.spec.ts`).
- `tsc --noEmit`: OK. `npm test`: 291/291. `npm run test:int`: 101/101.
- `eslint`: un error preexistente en `customers/.../categories-prisma.repository.ts:70`.
- Escenario 7 (403): cubierto desde la llegada de `identity`. El autor es el usuario de la sesión; se eliminó el error provisorio `ChangeAuthorUnknown`.
