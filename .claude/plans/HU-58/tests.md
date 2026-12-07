# Plan de tests — HU-58 Fix de fábricas (CU-58 a CU-61)

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios.** Los números agrupados (`3, 6`) son escenarios que se demuestran en un mismo `it`.

Criterio (decidido por el desarrollador): **70 % unitarios, 30 % integración, sin redundancias**. La integración es
lenta: **máximo 15 `it` por endpoint**, y solo para lo que únicamente la base o el HTTP real pueden demostrar
(forma del sobre de error, índices únicos, transacción real, búsqueda sin acentos, permisos y sesión, conteos).
Todo lo demás (validaciones, orden de reglas, decisiones del caso de uso) va en unitarios con fakes en memoria.

## Escenario → test

### Unitarios (U)

| # | Archivo › describe | Estado |
| --- | --- | --- |
| 4, 5, 7 | `factory-code.spec.ts` › `create` (3 caracteres, alfanumérico, vacío o espacios, mayúsculas) | ⏳ |
| 12 | `cuit.spec.ts` › dígito verificador; mensaje de formato en el DTO | ⏳ |
| 11, 14, 15, 18, 20, 21 | `create-factory.dto.spec.ts` › formato de CUIT, nombre obligatorio y largos, rubro obligatorio | ⏳ |
| 29 | `create-factory.dto.spec.ts` › `code` obligatorio también en la reactivación (mismo mensaje que 6) | ⏳ |
| 19, 35 | `create-factory.use-case.spec.ts` › rubro inactivo o inexistente (alta y reactivación) | ⏳ |
| 34, 36, 37, 38, 39 | `create-factory.use-case.spec.ts` › reactivación: nombre activo repetido, CUIT de activa, sin CUIT, código ajeno, otro CUIT | ⏳ |
| 33 | `create-factory.use-case.spec.ts` › rollback total si falla la reactivación de un encargado | ⏳ |
| 49, 50, 51 | `list-factories.dto.spec.ts` › `page`, `limit`, `search`, `includeInactive` | ⏳ |
| 70, 72, 77, 78 | `update-factory.use-case.spec.ts` › cuerpo vacío, restricciones del alta, orden 404 → `FACTORY_INACTIVE` → 400 → 409 | ⏳ |
| 71 | `update-factory.dto.spec.ts` › CUIT con otro formato o verificador inválido | ⏳ |
| 86, 98, 99 | `delete-factory.use-case.spec.ts` › falla a medias con rollback, orden `FACTORY_INACTIVE` → 400 → bloqueo | ⏳ |
| 89 | `delete-factory.dto.spec.ts` › `reason` de 255 y de 256 caracteres | ⏳ |
| 109 (reglas), 110 | `delete-manager.use-case.spec.ts` › guarda fecha, responsable y `reason` opcional | ⏳ |
| 113, 61, 80, 101 | → ya cubiertos por `parse-integer-path.pipe.spec.ts` (un pipe compartido para todos los ids de ruta) | — |
| 125, 126 | `list-managers.dto.spec.ts` › `page`, `limit`, `search`, `includeInactive`, `factoryId` | ⏳ |
| 40 | → cubierto por 24 y 25 (mismo guard de permisos) | — |
| 66 | — sin test: el PATCH solo escribe `factory_customer`, no toca la tabla `quote`; no hay camino de código que lo rompa | — |

### Integración (I): `test/modules/customers/` (lo escribe el autor-tests)

**`POST /factories`** (12 `it`) — `factories.int.spec.ts`

| # | `it` | Estado |
| --- | --- | --- |
| 1, 2, 10, 22 | alta: código en mayúsculas, CUIT sin guiones, sin CUIT ni condición de pago | ⏳ |
| 23 | ignora campos desconocidos | ⏳ |
| 3, 6 | `400` con el sobre y `details` del código | ⏳ |
| 8 | `409 FACTORY_CODE_TAKEN` sin distinguir mayúsculas (índice único) | ⏳ |
| 9 | el código de una fábrica dada de baja no se reutiliza | ⏳ |
| 13 | `409 FACTORY_CUIT_TAKEN` | ⏳ |
| 16, 17 | `409 FACTORY_NAME_TAKEN` entre activas; el nombre de una de baja se reutiliza | ⏳ |
| 26, 27 | reactivación: misma `id`, `200`, datos del cuerpo, código conservado | ⏳ |
| 30, 31, 32 | reactivación: solo vuelven los encargados de la cascada con la misma fecha | ⏳ |
| 28 | código distinto → `409 FACTORY_CODE_TAKEN` y sigue de baja | ⏳ |
| 24, 25 | `403` para roles sin permiso y `401` sin sesión | ⏳ |

**`GET /factories`** (7 `it`)

| # | `it` | Estado |
| --- | --- | --- |
| 41, 53 | solo activas, por nombre, con `total`, `page` y `limit` | ⏳ |
| 42 | `includeInactive=true` | ⏳ |
| 43, 44 | `search` por nombre, código y CUIT, sin mayúsculas ni acentos, con o sin guiones | ⏳ |
| 45, 46 | `categoryId` y `categoryId` inexistente | ⏳ |
| 47, 48 | `limit=1` y paginación | ⏳ |
| 52 | `activeManagerCount` cuenta solo activos | ⏳ |
| 54, 55, 56 | EC y ERP leen; otros roles `403`; sin sesión `401` | ⏳ |

**`GET /factories/:id`** (4 `it`)

| # | `it` | Estado |
| --- | --- | --- |
| 57, 59 | recurso completo, con `paymentTerms` nulo | ⏳ |
| 58, 104 | dada de baja: se devuelve con `active:false` y su historial | ⏳ |
| 60 | `404 FACTORY_NOT_FOUND` | ⏳ |
| 62, 63 | `403` y `401` | ⏳ |

**`PATCH /factories/:id`** (8 `it`)

| # | `it` | Estado |
| --- | --- | --- |
| 64, 65 | modifica; el código no cambia | ⏳ |
| 67, 68 | CUIT modificable y borrable | ⏳ |
| 69 | `code` en el cuerpo → `400` | ⏳ |
| 73 | `409 FACTORY_CUIT_TAKEN` (también con una de baja) | ⏳ |
| 74, 75 | nombre repetido entre activas; con una de baja, permitido | ⏳ |
| 76 | `409 FACTORY_INACTIVE` | ⏳ |
| 79 | `404` | ⏳ |
| 81, 82 | `403` y `401` | ⏳ |

**`DELETE /factories/:id`** (9 `it`)

| # | `it` | Estado |
| --- | --- | --- |
| 83, 87, 88 | baja con, sin motivo y con `{}`; se registran fecha, responsable y motivo | ⏳ |
| 84, 85, 96 | cascada: encargados activos de baja con motivo fijo y misma fecha; el de baja previa conserva sus datos | ⏳ |
| 90, 91, 92 | `409 FACTORY_HAS_ACTIVE_QUOTATIONS` con `Borrador` y `Cotizado`, y solo las no finales en el conteo y la lista | ⏳ |
| 93, 94 | cotizaciones finales o de otra fábrica no bloquean | ⏳ |
| 95 | si bloquea, los encargados siguen activos | ⏳ |
| 97 | `409 FACTORY_INACTIVE` | ⏳ |
| 100 | `404` | ⏳ |
| 102, 103 | `403` y `401` | ⏳ |
| 116 (rutas viejas) | `PATCH …/deactivate` (de fábrica y de encargado) y `POST …/restore` responden `404` | ⏳ |

**Encargados** — `managers.int.spec.ts` (`POST` 2 `it`, `PATCH` 1, `deactivate` 5, `GET /managers` 8)

| # | `it` | Estado |
| --- | --- | --- |
| 105, 106 | `POST …/managers` en fábrica de baja `409`, inexistente `404` | ⏳ |
| 107 | `GET …/managers/:id` de una fábrica de baja devuelve `isActive:false` | ⏳ |
| 108 | `PATCH` de encargado de fábrica de baja `409 FACTORY_INACTIVE` | ⏳ |
| 109, 110 | `DELETE` de encargado con y sin `reason`, se registran fecha y responsable | ⏳ |
| 111, 112 | `409 MANAGER_INACTIVE`, `404 MANAGER_NOT_FOUND` | ⏳ |
| 114, 115 | `403` y `401` | ⏳ |
| 117, 118 | solo activos de fábricas activas, con el resumen `factory` | ⏳ |
| 119 | `includeInactive=true` | ⏳ |
| 120, 121, 122 | `factoryId`, inexistente, y con inactivos | ⏳ |
| 123, 124 | `search` por nombre, apellido, mail y fábrica; no aparecen los de fábricas de baja | ⏳ |
| 127, 128, 129 | EC y ERP leen; otros `403`; sin sesión `401` | ⏳ |
| 130 | EC en el resto de las rutas de encargados `403` | ⏳ |

Niveles: **U** unitario · **I** integración (lo escribe el autor-tests) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

## Notas para el autor-tests

Escribí **como máximo 15 `it` por endpoint**, usando solo las filas de integración de arriba (un `it` puede cubrir
varios escenarios agrupados). No agregues casos que ya estén en unitarios.

Decisiones de detalle que fijan mensajes y códigos no definidos en el contrato (ver `progreso.md`, "Decisiones del desarrollador"):

- 409 por cotizaciones (90-92, 95): `code: FACTORY_HAS_ACTIVE_QUOTATIONS`, mensaje "No es posible dar de baja el cliente: tiene N cotizaciones en curso", cuerpo con `blockingQuotations: [{ id, number }]`.
- `FACTORY_NAME_TAKEN` (16, 74): `details [{ field: "legalName", message: "Ya existe una fábrica activa con ese nombre" }]`.
- Reactivación con código distinto (28): `409 FACTORY_CODE_TAKEN` con "El código no coincide con el de la fábrica dada de baja". Datos omitidos (`address`, `paymentTerms`) quedan `null`; respuesta `200`.
- El motivo de baja de los encargados en cascada es la constante `FACTORY_DEACTIVATED`, y la fecha de baja de la fábrica y de sus encargados es idéntica. Los datos de baja (fecha, motivo, responsable) no viajan en la API: se verifican leyendo la base con Prisma (`deactivatedAt`, `deactivationReason`, `deactivatedByUserId`, en `Factory` y en `Customer`). El escenario 31 se arma escribiendo esos campos directo en la base.
- Cotizaciones bloqueantes (90-95): se crean con Prisma (`quote_request` + `quote`) con estado `DRAFT`, `QUOTED` o finales (`EXPIRED`, `AWARDED`, `PARTIALLY_AWARDED`), y la fábrica sale del encargado de la solicitud. Estos estados migran a la tabla `status` en la parte 2: concentrarlos en un helper de `test/shared`.

## Overrides para el autor-tests

Ninguno: no hay puertos externos; el bloqueo por cotizaciones lee la base de la propia prueba.

## Conteo (70/30, integración con máximo 15 por endpoint)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | ~125 (VO, entidades, casos de uso con fakes, DTO, filtros) | |
| Integración | ~55 `it` (POST 12, GET lista 7, GET id 4, PATCH 8, DELETE 9, encargados ~15) | |

## Revisión manual

- Migración (paso 6): el desarrollador revisa el SQL generado, el relleno de `code` de las filas existentes y la eliminación del índice parcial del CUIT.

## Cobertura real al cierre (2026-12-07)

Tras `verificar.mjs`: 795 unitarias y 418 de integración (≈ 108 unitarias y 66 de integración en fábricas y encargados, sin contar rubros ni el resto).
No se crearon los specs `*.dto.spec.ts` previstos arriba: la forma del cuerpo y de la query se cubre desde integración.

Escenarios que **todavía no tienen un test propio** (los marcó la revisión): 14 y 18 (mensajes de forma del DTO), 29, 33 y 86 (rollback de la cascada y de la reactivación; el fake de transacción no revierte, hay que probarlo en integración), 49, 50 y 51 (validación de la query del listado), 78, 98 y 99 (orden de los chequeos con cuerpo inválido), 125 y 126 (query de `GET /managers`).
Además, `FACTORY_CUIT_TAKEN` se compara con `expect.any(String)` en vez del mensaje del contrato, y `blockingQuotations` solo verifica `id`, no `number`.

