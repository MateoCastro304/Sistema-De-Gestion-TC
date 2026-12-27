# Revisión del front — HU-20 Generar informe de cotización

Escrito por: revisor-front · 2026-12-27 (vuelta 3)
Archivos revisados: `docs/arquitectura/{frontend-estructura,frontend-mocks}.md`, `docs/testing/pruebas-frontend.md`, `frontend/src/features/files/{README.md,index.ts,api/files.db.ts,components/PdfPreviewModal.tsx,utils/download.ts}`, `frontend/src/features/quotations/{README.md,api/quotations.api.ts,api/quotations.mocks.ts,api/quotations.queries.ts,components/ReportModal.tsx,pages/QuotationDetailPage.tsx,types/quotation.ts,utils/errorMessages.ts,utils/report.ts}`, `frontend/src/styles/styles.css`, `frontend/e2e/quotations/report/report.e2e.spec.ts`, `escenarios.md`, `tests-front.md`, `progreso-front.md`. Se miró el commit `16d07cf` y los cambios sin commitear (del código, solo el README de `files`).

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Estructura: `index.ts` entre features, `app/providers`, imports `@/`, nombres, ruta/menú/panel | ✅ | `QuotationDetailPage.tsx:6` entra a `files` por su `index.ts`; `PdfPreviewModal.tsx:2` usa solo `app/providers`. Sin ruta ni menú nuevos: la acción vive en el detalle |
| 2 | `rules/frontend.md`: `shared/`, `http`, `ApiError`, `canAccess()`/`MODULE_ROLES`, estilos, accesibilidad, castellano | ✅ | `generateReport` usa `http`; `ReportModal.tsx:62-69` pone los `details` en su campo y lo demás por `code`; `QuotationDetailPage.tsx:75` usa `canAccess(roles, 'quoting')`; `ReportModal.tsx:149-173` tiene `radiogroup` rotulado y radios dentro de `label`; estilos `.report-*` en `styles.css` |
| 3 | Contrato: endpoints, campos, parámetros, errores tratados, nada fuera del alcance (§8) | ✅ | Pedido, cuerpo, respuesta, estados y errores según `API_CONTRACT_SPRINT_4.md:4863-4998`; `downloadPdf` (`files/utils/download.ts`) guarda el PDF con `fileName` (`:4973`) |
| 4 | Mocks: responden como el contrato, helpers de `shared/mocks/`, `authorize`, registrados, no exportados | ✅ | `quotations.mocks.ts`, `POST /api/quotations/:quotationId/report`: mensajes, `code` y `details` iguales al contrato (`:4976-4998`); usa `authorize`, `validationError` y `apiError`; registrado por `quotationHandlers` (`app/mocks/handlers.ts:86`) |
| 5 | Prototipo: títulos, rótulos, botones, mensajes y avisos (salvo §8 o decisión registrada) | ✅ | Título, texto, opciones con sus ayudas, "Generar PDF", mensajes de campo obligatorio, "Descargar PDF", "Imprimir" y "Cerrar" coinciden con el prototipo V4.0 |
| 6 | Escenarios y tests: cada escenario en `tests-front.md`, ninguno borrado ni reescrito, `rules/frontend-tests.md`, ningún test debilitado | ✅ | Están los 41 y `escenarios.md` es igual al de la rama de backend; 10 tests con etiqueta, `[DTC-8][CU-20]` y selectores por rol y rótulo. El archivo entró en un solo commit: con git no se ve su versión del paso 2 |
| 7 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | Resuelto el 7.1 de la vuelta 2: la fila de `PdfPreviewModal` salió de "Ver en grande" y está en "Qué hace cada archivo" (`features/files/README.md:57`), con dos celdas. La normativa no se editó |
| 8 | Alcance: nada fuera de la HU ni del backend; sin dependencias ni configuración nuevas sin decisión | ✅ | `git diff --stat b634f42`: sin cambios en backend, `package.json` ni configuración. `files/utils/download.ts` se agregó en el paso 8b, registrado en la bitácora de `progreso-front.md` |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

## Observaciones (no bloquean)

- `progreso-front.md`: la tabla de pasos no tiene las filas 8b y 8c. Conviene completarla en el cierre.
- `downloadPdf` cae a un enlace directo si S3 no permite CORS; `tests-front.md:90` lo deja como revisión manual. Falta comprobarlo con el bucket real.

**Veredicto:** lista para cerrar
