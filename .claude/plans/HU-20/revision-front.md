# Revisión del front — HU-20 Generar informe de cotización

Escrito por: revisor-front · 2026-12-27
Archivos revisados: `docs/arquitectura/{frontend-estructura,frontend-mocks}.md`, `docs/testing/pruebas-frontend.md`, `frontend/src/features/files/{README.md,index.ts,api/files.db.ts,components/PdfPreviewModal.tsx}`, `frontend/src/features/quotations/{README.md,api/quotations.api.ts,api/quotations.mocks.ts,api/quotations.queries.ts,components/ReportModal.tsx,pages/QuotationDetailPage.tsx,types/quotation.ts,utils/errorMessages.ts,utils/report.ts}`, `frontend/src/styles/styles.css`, `frontend/e2e/quotations/report/report.e2e.spec.ts`, `tests-front.md`, `progreso-front.md`. Leído como apoyo: `features/files/utils/download.ts` (no lo tocó la HU).

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Estructura: `index.ts` entre features, `app/providers`, imports `@/`, nombres, ruta/menú/panel | ✅ | `QuotationDetailPage.tsx:6` entra a `files` por su `index.ts`; `PdfPreviewModal.tsx:2` usa solo `app/providers`. Sin ruta ni menú nuevos: la acción vive en el detalle |
| 2 | `rules/frontend.md`: `shared/`, `http`, `ApiError`, `canAccess()`/`MODULE_ROLES`, estilos, accesibilidad, castellano | ✅ | `quotations.api.ts` usa `http`; `ReportModal.tsx:62-69` pone los `details` en su campo y lo demás por `code`; `QuotationDetailPage.tsx:75` usa `canAccess(roles, 'quoting')`; `ReportModal.tsx:149-168` tiene `radiogroup` rotulado y radios dentro de `label` (no hay radio en `shared/`); estilos en `styles.css` |
| 3 | Contrato: endpoints, campos, parámetros, errores tratados, nada fuera del alcance (§8) | ❌ | Ver 3.1. El pedido, el cuerpo, los estados admitidos y los errores (`400`, `404`, `409`, `502` con reintento) están bien |
| 4 | Mocks: responden como el contrato, helpers de `shared/mocks/`, `authorize`, registrados, no exportados | ✅ | `quotations.mocks.ts`, `POST /api/quotations/:quotationId/report`: mensajes, `code` y `details` iguales a `API_CONTRACT_SPRINT_4.md:4976-4998`; `authorize` con `MODULE_ROLES.quoting`; registrado por `quotationHandlers` (`app/mocks/handlers.ts:86`). El orden de errores no lo fija el contrato y está documentado |
| 5 | Prototipo: títulos, rótulos, botones, mensajes y avisos (salvo §8 o decisión registrada) | ✅ | Cotejado con `modalInforme` del prototipo V4.0: título, texto, opciones con su ayuda, "Generar PDF", mensajes de campo obligatorio, "Informe COT-n-m", "Descargar PDF", "Imprimir" y "Cerrar" coinciden |
| 6 | Escenarios y tests: cada escenario en `tests-front.md`, ninguno borrado ni reescrito, `rules/frontend-tests.md`, ningún test debilitado | ❌ | Ver 6.1 y 6.2. Están los 41 escenarios; etiqueta, `describe` y selectores siguen la regla. El archivo de tests es nuevo y sin commits: con git no se puede ver si cambió después del paso 2 |
| 7 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ❌ | Ver 7.1 a 7.3. La normativa no se editó |
| 8 | Alcance: nada fuera de la HU ni del backend; sin dependencias ni configuración nuevas sin decisión | ✅ | `git status`: solo archivos previstos en `progreso-front.md`; sin cambios en backend, `package.json` ni configuración |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

## Detalle de los ❌

### 3.1 "Descargar PDF" no descarga con la URL real de S3

- **Qué pasa:** `PdfPreviewModal.tsx:46` llama a `saveFile(url, fileName)`, que hace clic en un `<a download>` sin `target` (`features/files/utils/download.ts:7-15`). Con una URL de otro origen el navegador ignora `download`: depende de que S3 mande `Content-Disposition` (lo dice el mismo archivo, `:3-4`).
- **Por qué no alcanza:** la URL de `/files/{id}/download` sí trae `response-content-disposition=attachment` (`API_CONTRACT_SPRINT_4.md:6744`). La del informe no lo promete: "Se ve en el navegador; para descargar, el cliente usa `fileName`" (`:4973`, ejemplo en `:4965`). Con una URL así, el botón abre el PDF en la misma pestaña, saca al usuario de la app y no usa `fileName`.
- **Por qué no lo ven los E2E:** con los mocks el PDF es del mismo origen. `tests-front.md:90` lo anota como revisión manual, pero no hay una decisión registrada en `progreso-front.md`.
- **Qué se espera:** que el cliente descargue el PDF con `fileName` (por ejemplo, bajándolo a un `blob:`, como ya hace la impresión según `features/files/README.md:38`), o una decisión registrada, con el contrato aclarado, de que S3 manda el nombre.

### 6.1 El escenario 29 no comprueba que la cotización no cambia

`report.e2e.spec.ts:124` dice "la cotización no cambia" y el comentario de `:131` "la cotización conserva sus datos", pero solo se comprueba que el radio sigue elegido (`:132`). Falta afirmar algo de la cotización (por ejemplo, su estado) o decir en `tests-front.md:45` que esa parte queda sin test. Regla: `rules/frontend-tests.md:15-16`.

### 6.2 El escenario 6 prueba parte de las combinaciones sin decirlo

El escenario pide que se acepten las 5 (`escenarios.md:35`). Su test envía dos (`report.e2e.spec.ts:53-66`) y el del escenario 8 envía `NONE` + `ITEMIZED` (`:79-81`). `NONE` + `INCLUDED` y `DESCRIPTION` + `ITEMIZED` con componentes no se envían nunca, y `tests-front.md:22` lo da por cubierto con "acepta las combinaciones admitidas". Falta probarlas o anotar cuáles quedan afuera y por qué. Regla: `rules/frontend-tests.md:15-16`.

### 7.1 Fila mal ubicada en el README de `quotations`

`features/quotations/README.md:113`: la fila de `ReportModal.tsx` quedó en la tabla "Orden de compra (CU-23)", con dos celdas en una tabla de tres columnas y la ruta del archivo bajo "Qué". El informe ya está descripto en `:36`: la fila sobra ahí. Regla: `rules/docs.md`, "Descriptiva".

### 7.2 README de `files`: fila mal ubicada y dato que contradice el contrato

- `features/files/README.md:20`: la fila de `PdfPreviewModal.tsx` quedó en la tabla de "Ver en grande", con dos celdas de tres; corresponde a "Qué hace cada archivo" (`:49-62`), donde falta.
- `features/files/README.md:31`: dice que con la URL de S3 "el navegador usa el nombre que manda S3"; el contrato pone el nombre a cargo del cliente (`API_CONTRACT_SPRINT_4.md:4973`). Se corrige junto con 3.1.

### 7.3 Falta el test nuevo en el árbol de `pruebas-frontend.md`

`docs/testing/pruebas-frontend.md:106-112` lista los archivos de `e2e/quotations/` y no incluye `report/report.e2e.spec.ts`, que la HU agregó. La fila de cobertura (`:228`) sí está.

## Observaciones (no bloquean)

- `tests-front.md:53` nombra al `AT` "Administrador de Tecnología" y justifica con "ídem 36" (sin ningún módulo). Es "Administrativo Técnico" y tiene módulos (`domain/roles.ts:36`, `:61-66`); lo que no tiene es `quotations`.
- `report.e2e.spec.ts:155` llama al `ERP` "Encargado de Registro de Pedidos"; es "Encargado de Recepción" (`domain/roles.ts:33`).

**Veredicto:** requiere cambios: 3 puntos (3, 6, 7)
