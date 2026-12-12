# Plan de tests — CU-09 Registrar Tipo de Proceso (HU-09)

Contrato: `docs/api-contract/API_CONTRACT_SPRINT_2.md` §3.4 (`POST /process-types`) y §3.5 (`GET /exchange-rate`).

## Escenario → test

| # | Escenario | Nivel | Test |
| - | --------- | ----- | ---- |
| 1 | Alta exitosa, `createdAt = updatedAt`, precios guardados tal como llegan, sin historial | Integración | `technical-catalog/process-type/process-types.int.spec.ts` › `POST /process-types` › registra el tipo… (forma exacta, fila en base, 0 filas de historial) |
| 1 | Normalización del alta (trim, `""` → `null`, `nameKey`) | Unitario | `process-type.entity.spec.ts` |
| 2 | Duplicado sin distinguir mayúsculas, acentos ni espacios repetidos | Unitario | `text-key.spec.ts` (criterio) + `register-process-type.use-case.spec.ts` (409 antes de guardar) |
| 2 | `409 PROCESS_TYPE_NAME_TAKEN` con `details` en `name`, sin escribir | Integración | `it.each` con las dos variantes del contrato |
| 3 | Precio vacío / 0 / negativo / >2 decimales: un error por campo | Unitario | `money-amount.vo.spec.ts` + `process-type.entity.spec.ts` (mensajes por campo) |
| 3 | `400 VALIDATION_ERROR` con `details` por campo, base intacta | Integración | un caso representativo (dos campos inválidos a la vez) |
| 4 | Nombre vacío / >100 / descripción >500 | Unitario | `process-type.entity.spec.ts` |
| 4 | `400` sobre `name`/`description` y campo no declarado | Integración | un caso de `name` vacío y uno de campo no declarado |
| 5 | 401 / 403 | Integración | Cubiertos por `test/modules/identity/authorization.int.spec.ts`: sin sesión → `401 UNAUTHENTICATED` en las cinco rutas de tipos de proceso y tipo de cambio, y la matriz de roles (solo AT y EC; JT, ER, ERP y AS → `403 FORBIDDEN`, y un `403` en escritura no cambia nada) |
| — | El alta guarda como creador al usuario de la sesión (`created_by_user_id`) | Unitario + integración | `register-process-type.use-case.spec.ts`; `process-types.int.spec.ts` › `POST` (`createdByUserId === api.userId`) |
| 6 | `GET /exchange-rate` 200 con la cotización (fresca, vencida con fuente OK, vencida con fuente caída) | Unitario | `get-exchange-rate.use-case.spec.ts` |
| 6 | Forma exacta `{ rate, updatedAt }` | Integración | `technical-catalog/process-type/get-exchange-rate.int.spec.ts` con proveedor falso |
| 7 | `502 EXCHANGE_RATE_UNAVAILABLE` sin cotización previa | Unitario | `get-exchange-rate.use-case.spec.ts`; integración: un caso |
| 8 | Cálculo vinculado | — | Es del cliente; el backend lo cubre con el esc. 1 (guarda sin recalcular, p. ej. 3100 / 2.24 / 1385.5) |

## Respuestas textuales del contrato

- `201`: `{ id, name, description, hourlyRateArs, hourlyRateUsd, exchangeRate, createdAt, updatedAt }` (claves exactas).
- `400 VALIDATION_ERROR`, message "Los datos enviados no son válidos.", `details[{ field, message }]`:
  - `name`: "Ingresá el nombre del tipo de proceso"
  - `hourlyRateArs`: "Ingresá el precio hora en pesos" / "El precio hora en pesos tiene que ser un número mayor a 0"
  - `hourlyRateUsd`: "Ingresá el precio hora en dólares" / "El precio hora en dólares admite como máximo dos decimales"
  - `exchangeRate`: "Ingresá un tipo de cambio mayor a 0, con hasta dos decimales"
- `409 PROCESS_TYPE_NAME_TAKEN`: "Ya existe un tipo de proceso con ese nombre", `details[{ field: "name", ... }]`.
- `502 EXCHANGE_RATE_UNAVAILABLE`: "No se pudo obtener la cotización del dólar. Ingresá el tipo de cambio a mano."

## Conteo 70/30 (CU-09)

Unitarias: TextKey, MoneyAmount, ProcessType, RegisterProcessType, GetExchangeRate, mappers. Integración: 5 en `process-types` + 3 en `exchange-rate`. Conteo real: 20 unitarias (TextKey 5, MoneyAmount 13, ProcessType 5, RegisterProcessType 4, GetExchangeRate 4, menos solapes) frente a 9 de integración (6 + 3).

## Estado al cierre

- `tsc --noEmit`: OK. `npm test`: 259/259. `npm run test:int`: 67/67 (incluye las 9 nuevas).
- `eslint`: un error preexistente en `customers/.../categories-prisma.repository.ts:70`, ajeno a esta HU.
- Escenario 5 (401/403): cubierto desde la llegada de `identity`.
- Revisión manual: `GET /exchange-rate` real contra dolarapi.com (los tests usan fuente falsa).
