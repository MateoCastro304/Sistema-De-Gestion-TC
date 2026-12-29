# Revisión — HU-20 Generar Informe de Cotización

Escrito por: revisor-hu · 2026-12-26 · segunda vuelta
Alcance: solo los ❌ de la primera vuelta (3.a, 3.b, 5.a, 5.b, 6.a, 9.a, 9.b). Los puntos 1, 2, 4, 7 y 8 conservan el resultado de la primera; de ellos solo se volvió a correr `fronteras.mjs`. No se corrieron tests, lint ni builds: que los tests nuevos pasen no está comprobado acá.

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Fronteras y propiedad del dato (ADR-014) | ✅ | `fronteras.mjs --todo`: sin violaciones nuevas en 566 archivos |
| 2 | `rules/backend.md` (agregado, transiciones, `create`/`reconstruct`, errores, DTO, controller) | ✅ | Primera vuelta. Ver observación 1 |
| 3 | Contrato: status, `code`, `details`, forma, orden de los chequeos, rechazo sin escritura | ✅ | 3.a y 3.b corregidos |
| 4 | Máquina de estados: transiciones ilegales rechazadas por la entidad | ✅ | Primera vuelta: `Quotation.assertIssued()` |
| 5 | Tests (`rules/backend-tests.md`): falsos positivos, redundancia, límites, 70/30 | ✅ | 5.a y 5.b corregidos. 5.c queda sin cambios por decisión del desarrollador |
| 6 | Cada escenario de `escenarios.md` está en `tests.md`, ninguno borrado ni reescrito | ❌ | 6.a: los escenarios ya están demostrados; falta el conteo real |
| 7 | Ningún desvío nuevo ni entrada nueva en la línea base | ✅ | `desvios-conocidos.json` sin cambios |
| 8 | Esquema: migración nueva, sin editar las versionadas | ➖ | No se tocó `backend/prisma/` |
| 9 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ❌ | 9.a corregido; 9.b, falta un dato. La normativa no se editó |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

## Lo que sigue fallando

### 6.a — Falta el conteo real en `tests.md`

`tests.md:68-69`: la columna "Real" sigue vacía. Los valores son 26 unitarias y 10 de integración.

### 9.b — El README del conversor no dice qué pasa con el informe sin `FILE_CONVERTER_URL`

`services/file-converter/README.md:221` sigue explicando solo que "los archivos esperan en `PROCESSING`". Sin esa
variable, el informe falla (`http-quotation-report-renderer.adapter.ts:28-30`) y el endpoint responde
`502 REPORT_GENERATION_FAILED`. Regla: `rules/docs.md`, "Descriptiva: se mantiene al día".

## Lo que quedó corregido

| Punto | Evidencia |
| --- | --- |
| 3.a | El cliente manda el informe sin convertir las fechas (`http-quotation-report-renderer.adapter.ts:37`); el lector ya las da como `AAAA-MM-DD` (`prisma-quotation-header.reader.ts:6,46-47`) |
| 3.b | `discard` registra la falla del borrado y se conserva el error original (`generate-quotation-report.use-case.ts:91-103`), con test (`generate-quotation-report.use-case.spec.ts:179-186`) |
| 5.a | Los specs usan `AAAA-MM-DD` (`http-quotation-report-renderer.adapter.spec.ts:8-9,29`; `generate-quotation-report.use-case.spec.ts:38-39`) |
| 5.b | Claves exactas del informe, el ítem y el componente, con un origen que trae material, horas, tercerizados, repuestos y proveedor (`quotation-report.vo.spec.ts:256-311`) |
| 6.a (escenarios) | Escenario 1 en REP e INT (`tests.md:12`); número de ítem y plazo en `quotation-report.vo.spec.ts:271`; "15 d. háb." en `test_report.py:111` |
| 9.a | Clave, vigencia y casos de uso nuevos en `almacenamiento.md:100-101,131-137` |
| 9.b (resto) | Introducción, diagrama y tabla de carpetas (`README.md:3-6,105,205-206`) |

## Conteo de tests (por `it`; `it.each` cuenta uno)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias (VO 3, REP 12, UC 11) | 23 | 26 |
| Integración | 18 | 10 |

72 / 28. Aparte: los `it` de los adaptadores y de los casos de uso nuevos de `files`, y 7 tests de `pytest`.

## Observaciones (no son ❌)

1. `ReportGenerationFailed` extiende `DomainError` y no una familia: ninguna corresponde a `502`. Está en el filtro
   del módulo con su status, como pide `backend.md` ("Convivencia con los filtros de módulo").
2. La identificación agrega "· variante" (`quotation-report.vo.ts:174`), que el contrato (`:4909`) no menciona para
   el informe. No contradice los ejemplos; conviene confirmarlo.
3. Con desglose y cantidad 1, el PDF no muestra el precio unitario (`report_renderer.py:117,154-155`): es igual al
   total del ítem. El contrato lo lista por ítem (`:4909-4911`), aunque su ejemplo `ITEMIZED` (`:4946`) tampoco lo
   muestra.
4. Nueva: dos frases de `almacenamiento.md` no contemplan el informe. `:31` dice que en `archivos` escribe "Solo el
   backend, al confirmar" y `:256`, que `quoting` registra archivos solo para las solicitudes. No estaban en la
   primera revisión; conviene ajustarlas junto con 9.b.

**Veredicto:** requiere cambios: 2 puntos (6, 9)
