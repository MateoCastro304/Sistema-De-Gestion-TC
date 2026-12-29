# Plan de tests — HU-20 Generar Informe de Cotización

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo.

## Escenario → test

Archivos: **VO** = `report-options.vo.spec.ts` · **REP** = `quotation-report.vo.spec.ts` · **UC** =
`generate-quotation-report.use-case.spec.ts` · **INT** = `test/modules/quoting/generate-quotation-report.int.spec.ts`.

| # | Nivel | Archivo | Estado |
| --- | --- | --- | --- |
| 1 | U + I | REP, INT | ✅ |
| 2 | U | REP | ✅ |
| 3 | U | REP | ✅ |
| 4 | U | REP | ✅ |
| 5 | U | REP | ✅ |
| 6 | I | INT | ✅ |
| 7 | U | VO | ✅ |
| 8 | U | UC | ✅ |
| 9 | U | REP | ✅ |
| 10 | U | REP | ✅ |
| 11 | U | REP | ✅ |
| 12 | U | REP | ✅ |
| 13 | I | INT | ✅ |
| 14 | I | INT | ✅ |
| 15 | I | INT | ✅ |
| 16 | I | INT | ✅ |
| 17 | U | REP | ✅ |
| 18 | U | REP | ✅ |
| 19 | U | REP | ✅ |
| 20 | U | REP | ✅ |
| 21 | U | REP | ✅ |
| 22 | U | REP | ✅ |
| 23 | I | INT | ✅ |
| 24 | U | UC | ✅ |
| 25 | U | UC | ✅ |
| 26 | U | UC | ✅ |
| 27 | U | UC | ✅ |
| 28 | U | UC | ✅ |
| 29 | I | INT | ✅ |
| 30 | U | UC | ✅ |
| 31 | I | INT | ✅ |
| 32 | U | UC | ✅ |
| 33 | I | INT | ✅ |
| 34 | I | INT | ✅ |
| 35 | I | INT | ✅ |
| 36 | I | INT | ✅ |
| 37 | I | INT | ✅ |
| 38 | I | INT | ✅ |
| 39 | I | INT | ✅ |
| 40 | I | INT | ✅ |
| 41 | I | INT | ✅ |

La plantilla del PDF se prueba con `pytest` en `services/file-converter/tests` (paso 5).

## Overrides para el autor-tests

- `QuotationReportRenderer` (puerto nuevo), en
  `backend/src/subsystems/quoting/core/domain/ports/quotation-report-renderer.port.ts`:
  `abstract render(report: QuotationReport, uploadUrl: string): Promise<{ sizeBytes: number }>`. Si el PDF no
  se puede generar lanza `ReportGenerationFailed`
  (`core/domain/errors/report-generation-failed.error.ts`, sin argumentos obligatorios).

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | 23 | 26 |
| Integración | 18 | 10 |

## Revisión manual

- Aspecto del PDF (formato de Tornería Castro).
