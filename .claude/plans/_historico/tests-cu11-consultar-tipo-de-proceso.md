# Plan de tests — CU-11 Consultar Tipo de Proceso (HU-11)

Contrato: `docs/api-contract/API_CONTRACT_SPRINT_2.md` §3.4 (`GET /process-types`, `GET /process-types/{processTypeId}`, `GET /process-types/{processTypeId}/history`).

## Escenario → test

| # | Escenario | Nivel | Test |
| - | --------- | ----- | ---- |
| 1 | Listado ordenado por nombre, forma `{ items, total, page, limit }`, `limit` por defecto 20 | Integración | `technical-catalog/process-type/process-types.int.spec.ts` › `GET /process-types` › lista ordenada por nombre con la forma exacta del contrato (3 tipos con nombres en desorden y con acentos/mayúsculas; `Object.keys` de cada item y del cuerpo) |
| 1 | Paginación (`page`, `limit`) y `total` independiente de la página | Integración | mismo describe: `limit=1&page=2` devuelve el segundo, `total` = cantidad total |
| 1 | Encabezado "N tipos registrados" (`limit=1` sin filtros → `total`) | — | Cubierto por la paginación de arriba (es el mismo comportamiento) |
| 2 | Búsqueda por nombre sin distinguir mayúsculas ni acentos | Unitario | `text-key.spec.ts` (criterio ya cubierto en la HU anterior) |
| 2 | `search=torno` filtra por contiene sobre `name_key` | Integración | `GET /process-types` › filtra por `search` ("TORNO", "tórno" encuentran "Mecanizado Torno CNC") |
| 4 | Sin resultados: `200`, `items: []`, `total: 0` | Integración | `GET /process-types` › búsqueda sin coincidencias |
| 3 | Detalle `200` con la forma exacta del recurso | Integración | `GET /process-types/:id` › devuelve el tipo de proceso |
| 3 | Historial más reciente primero, con `changedBy {id, username}`, sin paginar | Integración | `GET /process-types/:id/history` › ordena del más reciente al más antiguo (2 registros con `changedAt` distintos) |
| 3 | Historial vacío para un tipo sin cambios | Integración | `GET /process-types/:id/history` › `items: []` |
| 3, 7 | `404` del detalle y del historial si el tipo no existe | Unitario | `get-process-type-by-id.use-case.spec.ts`, `get-process-type-history.use-case.spec.ts` (lanzan `ProcessTypeNotFound`) |
| 7 | `404 PROCESS_TYPE_NOT_FOUND` con `code` y `path` | Integración | una vez, sobre el detalle (el filtro es el mismo para el historial) |
| 7 | `400 INVALID_PATH_PARAMETER` con `details[{ field: "processTypeId" }]` | Unitario | `parse-integer-path.pipe.spec.ts` (`abc`, `1.5`, `-`, vacío) |
| 7 | Idem, extremo a extremo | Integración | un caso (`/process-types/abc`) |
| 8 | `page=0`, `limit=0`, `limit=101`, parámetro desconocido → `400 VALIDATION_ERROR` con `details` | Integración | `it.each` sobre el listado, `details.field` = parámetro; sin tocar la base |
| 5, 6 | `403 FORBIDDEN` / `401` | Integración | Cubiertos por `test/modules/identity/authorization.int.spec.ts`: sin sesión → `401 UNAUTHENTICATED` en las cinco rutas de tipos de proceso y tipo de cambio, y la matriz de roles (solo AT y EC; JT, ER, ERP y AS → `403 FORBIDDEN`, y un `403` en escritura no cambia nada) |

Reglas del contrato sin test propio: formato de montos y fechas en la pantalla (cliente); "sin tipos dados de baja" (la tabla no se filtra por estado).

## Respuestas textuales del contrato

- `200` listado: `{ items: [{ id, name, description, hourlyRateArs, hourlyRateUsd, exchangeRate, createdAt, updatedAt }], total, page, limit }`.
- `200` detalle: el mismo recurso (claves exactas).
- `200` historial: `{ items: [{ id, changedAt, changedBy: { id, username }, exchangeRate, previousValueUsd, newValueUsd }] }`.
- `400 INVALID_PATH_PARAMETER`: message "El identificador del tipo de proceso no es válido.", `details: [{ field: "processTypeId", message: "Debe ser un número entero válido." }]`.
- `400 VALIDATION_ERROR` (consulta): `details` con el parámetro inválido en `field`.
- `404 PROCESS_TYPE_NOT_FOUND`: message "No se encontró el tipo de proceso solicitado.", sin `details`.

## Conteo 70/30 (CU-11)

Previsto: unitarias ≈ 8 (3 casos de uso: 2 de `404`, listado con paginación mínima; pipe: 4 variantes; mapper de historial) frente a integración ≈ 9 (listado 3, búsqueda 2, detalle 2, historial 2, consulta inválida con `it.each`). Es una referencia, no un umbral; se ajusta al cerrar.

## Estado al cierre

- Conteo real: unitarias 13 (casos de uso 4, pipe 7 con `it.each`, más el entity de cambio sin spec propio) frente a integración 16 (`technical-catalog/process-type/process-types.int.spec.ts`: listado 4+4 variantes, detalle 3, historial 3).
- `tsc --noEmit`: OK. `npm test`: 270/270. `npm run test:int`: 83/83.
- `eslint`: un error preexistente en `customers/.../categories-prisma.repository.ts:70`.
- Escenarios 5 y 6 (401/403): cubiertos desde la llegada de `identity`.
- Para integrar las pruebas hubo que restaurar `@IsOptional()` en `STORAGE_DRIVER` (`env.validation.ts`), perdido en el merge `e9036e4`.

## Reorganización (recurso /process-types en un solo archivo)

Las pruebas de integración de alta, consulta y modificación viven juntas en `technical-catalog/process-type/process-types.int.spec.ts`, un `describe` por endpoint (el PATCH con sub-describes por el historial). Se dejó una por comportamiento que necesita HTTP y base real; el resto lo cubren los unitarios:
- listado vacío, `items` y `total`: `process-type-list.response.spec.ts`; historial vacío: `process-type-history.response.spec.ts`;
- 404 de detalle, historial y PATCH: `query-process-types.use-cases.spec.ts` y `modify-process-type.use-case.spec.ts`;
- `INVALID_PATH_PARAMETER`: `parse-integer-path.pipe.spec.ts` (más un caso de punta a punta en el detalle);
- mensajes de validación, `{}`, sin cambios y tipo de cambio ignorado: `process-type.entity.spec.ts` y `process-type.modify.spec.ts`;
- búsqueda sin acentos: `text-key.spec.ts` (más un caso en el listado).

Conteo al cierre: unitarias 295 en total (+4 de mappers), integración del recurso: POST 4, GET lista 3, GET detalle 3, GET historial 1, PATCH 8.
