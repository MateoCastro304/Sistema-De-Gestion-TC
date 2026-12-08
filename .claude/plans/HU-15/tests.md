# Plan de tests — HU-15 Consultar cotizaciones

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

## Escenario → test

Cada escenario va **una sola vez**, en el nivel más bajo que lo puede demostrar (`rules/backend-tests.md`).

| # | Nivel | Archivo › describe › it | Estado |
| --- | --- | --- | --- |
| 1 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › sin filtros: todas con borradores, orden, desempate y campos (finalPrice y expiresAt null) | ⏳ |
| 2 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › sin filtros: todas con borradores, orden, desempate y campos (finalPrice y expiresAt null) | ⏳ |
| 3 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › paginación por defecto y segunda página con total | ⏳ |
| 4 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › paginación por defecto y segunda página con total | ⏳ |
| 5 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › filtra por encargado y por fábrica | ⏳ |
| 6 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › filtra por encargado y por fábrica | ⏳ |
| 7 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › drawing: parcial, todas las revisiones, sin distinguir mayúsculas/espacios/guiones y código interno | ⏳ |
| 8 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › drawing: parcial, todas las revisiones, sin distinguir mayúsculas/espacios/guiones y código interno | ⏳ |
| 9 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › drawing: parcial, todas las revisiones, sin distinguir mayúsculas/espacios/guiones y código interno | ⏳ |
| 10 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › estado (cinco valores) y responsable (quien creó) | ⏳ |
| 11 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › estado (cinco valores) y responsable (quien creó) | ⏳ |
| 12 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › search sin mayúsculas ni acentos; fechas inclusivas, solo desde, solo hasta | ⏳ |
| 13 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › search sin mayúsculas ni acentos; fechas inclusivas, solo desde, solo hasta | ⏳ |
| 14 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › search sin mayúsculas ni acentos; fechas inclusivas, solo desde, solo hasta | ⏳ |
| 15 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › rango invertido → 400 con details | ⏳ |
| 16 | U | `list-quotations.use-case.spec.ts` › desde = hasta es válido | ⏳ |
| 17 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › combina filtros y sin resultados | ⏳ |
| 18 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › combina filtros y sin resultados | ⏳ |
| 19 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › sin filtros: todas con borradores, orden, desempate y campos (finalPrice y expiresAt null) | ⏳ |
| 20 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › sin filtros: todas con borradores, orden, desempate y campos (finalPrice y expiresAt null) | ⏳ |
| 21 | U | `list-quotations.use-case.spec.ts` › managerId sin factoryId | ⏳ |
| 22 | U | `list-quotations-query.dto.spec.ts` › status inválido, page/limit, largos, fechas mal formadas y parámetro desconocido | ⏳ |
| 23 | U | `list-quotations-query.dto.spec.ts` › status inválido, page/limit, largos, fechas mal formadas y parámetro desconocido | ⏳ |
| 24 | U | `list-quotations-query.dto.spec.ts` › status inválido, page/limit, largos, fechas mal formadas y parámetro desconocido | ⏳ |
| 25 | U | `list-quotations-query.dto.spec.ts` › status inválido, page/limit, largos, fechas mal formadas y parámetro desconocido | ⏳ |
| 26 | U | `list-quotations-query.dto.spec.ts` › status inválido, page/limit, largos, fechas mal formadas y parámetro desconocido | ⏳ |
| 27 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › permisos: sin sesión 401; JT, ER, AT y AS 403; ERP y EC 200 | ⏳ |
| 28 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › permisos: sin sesión 401; JT, ER, AT y AS 403; ERP y EC 200 | ⏳ |
| 29 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › permisos: sin sesión 401; JT, ER, AT y AS 403; ERP y EC 200 | ⏳ |
| 30 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › permisos: sin sesión 401; JT, ER, AT y AS 403; ERP y EC 200 | ⏳ |
| 31 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › permisos: sin sesión 401; JT, ER, AT y AS 403; ERP y EC 200 | ⏳ |
| 32 | I | `test/modules/quoting/list-quotations.int.spec.ts` › `GET /quotations` › permisos: sin sesión 401; JT, ER, AT y AS 403; ERP y EC 200 | ⏳ |
| 33 | I | `test/modules/quoting/get-quotation-detail.int.spec.ts` › `GET /quotations/:quotationId` › EC: borrador (projectedExpiresAt, todo lo registrado) y cotizada; status sin indicador de retomar | ⏳ |
| 34 | I | `test/modules/quoting/get-quotation-detail.int.spec.ts` › `GET /quotations/:quotationId` › ERP sin desglose de costos (también en borrador); ERP y EC recibe versión EC | ⏳ |
| 35 | I | `test/modules/quoting/get-quotation-detail.int.spec.ts` › `GET /quotations/:quotationId` › ERP sin desglose de costos (también en borrador); ERP y EC recibe versión EC | ⏳ |
| 36 | I | `test/modules/quoting/get-quotation-detail.int.spec.ts` › `GET /quotations/:quotationId` › EC: borrador (projectedExpiresAt, todo lo registrado) y cotizada; status sin indicador de retomar | ⏳ |
| 37 | I | `test/modules/quoting/get-quotation-detail.int.spec.ts` › `GET /quotations/:quotationId` › EC: borrador (projectedExpiresAt, todo lo registrado) y cotizada; status sin indicador de retomar | ⏳ |
| 38 | I | `test/modules/quoting/get-quotation-detail.int.spec.ts` › `GET /quotations/:quotationId` › EC: borrador (projectedExpiresAt, todo lo registrado) y cotizada; status sin indicador de retomar | ⏳ |
| 39 | I | `test/modules/quoting/get-quotation-detail.int.spec.ts` › `GET /quotations/:quotationId` › EC: borrador (projectedExpiresAt, todo lo registrado) y cotizada; status sin indicador de retomar | ⏳ |
| 40 | I | `test/modules/quoting/get-quotation-detail.int.spec.ts` › `GET /quotations/:quotationId` › ERP sin desglose de costos (también en borrador); ERP y EC recibe versión EC | ⏳ |
| 41 | I | `test/modules/quoting/get-quotation-detail.int.spec.ts` › `GET /quotations/:quotationId` › inexistente 404 QUOTATION_NOT_FOUND; id no entero 400 INVALID_PATH_PARAMETER | ⏳ |
| 42 | I | `test/modules/quoting/get-quotation-detail.int.spec.ts` › `GET /quotations/:quotationId` › inexistente 404 QUOTATION_NOT_FOUND; id no entero 400 INVALID_PATH_PARAMETER | ⏳ |
| 43 | I | `test/modules/quoting/get-quotation-detail.int.spec.ts` › `GET /quotations/:quotationId` › sin sesión 401; sin ERP ni EC 403 | ⏳ |
| 44 | I | `test/modules/quoting/get-quotation-detail.int.spec.ts` › `GET /quotations/:quotationId` › sin sesión 401; sin ERP ni EC 403 | ⏳ |
| 45 | I | `test/modules/quoting/quotation-responsibles.int.spec.ts` › `GET /quotation-responsibles` › distintos sin repetir y ordenados; incluye dados de baja; lista vacía | ⏳ |
| 46 | I | `test/modules/quoting/quotation-responsibles.int.spec.ts` › `GET /quotation-responsibles` › ERP 200; sin sesión 401; sin ERP ni EC 403 | ⏳ |
| 47 | I | `test/modules/quoting/quotation-responsibles.int.spec.ts` › `GET /quotation-responsibles` › distintos sin repetir y ordenados; incluye dados de baja; lista vacía | ⏳ |
| 48 | I | `test/modules/quoting/quotation-responsibles.int.spec.ts` › `GET /quotation-responsibles` › distintos sin repetir y ordenados; incluye dados de baja; lista vacía | ⏳ |
| 49 | I | `test/modules/quoting/quotation-responsibles.int.spec.ts` › `GET /quotation-responsibles` › ERP 200; sin sesión 401; sin ERP ni EC 403 | ⏳ |
| 50 | I | `test/modules/quoting/quotation-responsibles.int.spec.ts` › `GET /quotation-responsibles` › ERP 200; sin sesión 401; sin ERP ni EC 403 | ⏳ |

Niveles: **U** unitario · **I** integración (lo escribe el autor-tests) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

## Overrides para el autor-tests

Ninguno: la lista usa la base real y los ACL internos; no hay puertos externos nuevos.

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | ~13 (ListQuotations 7, DTO de la query 3, find-part-ids 1, responsibles 2) | |
| Integración | 15 `it` (9 lista, 4 detalle, 2 responsables) | |

## Revisión manual

- Escenarios 14-16 y 38-40 ("Retomar"): lo decide el cliente; el backend solo expone `status`. Sin revisión manual en backend.
