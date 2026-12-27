# Plan de tests del front — HU-20 Generar informe de cotización

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

## Escenario → test

El PDF lo arma el backend: el front pide el informe con `components` y `discounts`, y muestra la `url` que
vuelve. Por eso el contenido del PDF (importes, identificación de la pieza, observaciones, redondeo, costos
internos) no se prueba en el navegador: con los mocks el PDF es siempre el mismo archivo de ejemplo.

Archivo de los E2E: `e2e/quotations/report/report.e2e.spec.ts` › `[DTC-8][CU-20] Generar informe de cotización`.

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | — | sin test: el contenido del PDF lo arma el backend (importes, seña, precio final, columnas por ítem) | — |
| 2 | — | sin test: ídem 1 (encabezado y datos del PDF) | — |
| 3 | — | sin test: ídem 1 (identificación de la pieza en el PDF) | — |
| 4 | — | sin test: ídem 1 (observaciones al pie del PDF) | — |
| 5 | — | sin test: ídem 1 (sin observaciones ni seña en el PDF) | — |
| 6 | E2E | `e2e/quotations/report/report.e2e.spec.ts` › `[DTC-8][CU-20] Generar informe de cotización` › el formulario ofrece los niveles de detalle y acepta las combinaciones admitidas | ✅ |
| 7 | E2E | idem › una cotización sin componentes no pregunta por ellos y genera el informe | ✅ |
| 8 | E2E | idem › la elección no se conserva: cada informe vuelve a pedir el nivel de detalle | ✅ |
| 9 | — | sin test: ídem 1 (componentes no mostrados, en el PDF) | — |
| 10 | — | sin test: ídem 1 (componentes con descripción, en el PDF) | — |
| 11 | — | sin test: ídem 1 (componentes con precio, en el PDF) | — |
| 12 | — | sin test: ídem 1 (solo primer nivel con importes, en el PDF) | — |
| 13 | E2E | idem › con componentes con precio, los descuentos incluidos no se pueden elegir | ✅ |
| 14 | E2E | idem › sin elegir cómo mostrar los descuentos avisa en el campo y no genera | ✅ |
| 15 | — | sin test: la pantalla no puede mandar un valor fuera del enumerado de `discounts` (son opciones fijas) | — |
| 16 | — | sin test: ídem 15 para `components` | — |
| 17 | — | sin test: ídem 1 (descuentos discriminados en el PDF) | — |
| 18 | — | sin test: ídem 1 | — |
| 19 | — | sin test: ídem 1 (descuentos incluidos en el PDF) | — |
| 20 | — | sin test: ídem 1 (nunca costos internos: es del PDF) | — |
| 21 | — | sin test: ídem 1 (moneda y dos decimales en el PDF) | — |
| 22 | — | sin test: ídem 1 (redondeo del PDF) | — |
| 23 | E2E | idem › un borrador no ofrece "Generar informe" | ✅ |
| 24 | E2E | idem › el Encargado de Cotización ve "Generar informe" en una cotización emitida (Cotizada, Vencida, Adjudicada y Adjudicada parcial) | ✅ |
| 25 | E2E | (el mismo test del 24) | ✅ |
| 26 | E2E | (el mismo test del 24) | ✅ |
| 27 | E2E | (el mismo test del 24) | ✅ |
| 28 | — | sin test: ídem 1 (datos vigentes: los arma el backend al pedirlo) | — |
| 29 | E2E | idem › si falla la generación avisa, permite reintentar y la cotización no cambia | ✅ |
| 30 | E2E | (el mismo test del 29: el reintento con el servicio disponible genera el informe) | ✅ |
| 31 | — | sin test: el PDF se guarda en S3 como `QUOTE_DOCUMENT`; el mock no guarda nada | — |
| 32 | — | sin test: no se registra en el historial; el mock no lo escribe y la pantalla no lo puede provocar | — |
| 33 | E2E | idem › genera el informe, lo muestra con su nombre y ofrece "Descargar PDF", "Imprimir" y "Cerrar" | ✅ |
| 34 | → | ya cubierto por `e2e/quotations/consult/consult.e2e.spec.ts` › `[DTC-3][CU-15] Consultar cotizaciones: acceso` › Jefe de Taller › el Jefe de Taller abre el listado y ve "Acceso denegado" | — |
| 35 | E2E | idem › el ERP ve la cotización emitida sin "Generar informe" | ✅ |
| 36 | — | sin test: el Encargado de Reportes no tiene ningún módulo (`MODULE_ROLES`); entra por la matriz, no por esta pantalla | — |
| 37 | — | sin test: ídem 36 (Administrativo Técnico: tiene módulos, pero no `quotations`) | — |
| 38 | — | sin test: ídem 36 (Administrador de Sistema) | — |
| 39 | — | sin test: el `401` lo trata la sesión de `http` (E2E de `auth`), no esta pantalla | — |
| 40 | — | sin test: la pantalla no puede pedir el informe de una cotización que no existe (el detalle ya la rechaza al abrirla) | — |
| 41 | — | sin test: el `quotationId` sale de la ruta del detalle, que ya valida el número | — |

Niveles: **E2E** Playwright contra los mocks (lo escribe el autor-e2e) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · 🔴 en rojo (antes de la pantalla) · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-e2e

- Archivo destino: `frontend/e2e/quotations/report/report.e2e.spec.ts`
- Etiqueta: `@sprint4` · Jira: `DTC-8` · CU: `CU-20`
- Mocks de la feature: `frontend/src/features/quotations/api/quotations.mocks.ts` y `quotations.db.ts` (el PDF de ejemplo viene de `features/files/api/mock-assets/`)
- Usuarios de prueba por rol: EC → `fpaz` y `dcastro` · ERP → `mrios` · JT → `rsanchez` (ver `e2e/support/session.ts`)
- Datos: COT-120-1 (Cotizada, `dcastro`, sin componentes), COT-117-1 (Vencida), COT-119-1 (Adjudicada), COT-118-1 (Adjudicada parcial), COT-109-1 (Cotizada, `fpaz`, con conjuntos y componentes), COT-121-1 (Borrador)
- Falla simulada (esc. 29 y 30): clave propia `castro-mock-report-failure` en `localStorage`, como la de la orden de compra (`castro-mock-purchase-order-failure`): con ella `POST …/report` responde `502 REPORT_GENERATION_FAILED`
- Ruta nueva: ninguna (la acción vive en el detalle de la cotización, `/cotizaciones/:id`)

## Faltan en los mocks

Nada todavía: el paso 1 los crea.

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 10 | 10 (10 en verde) |
| Escenarios con test (E2E) | 14 | 14 |
| Escenarios sin test (—) | 26 | 26 |
| Escenarios ya cubiertos (→) | 1 | 1 |

## Revisión manual

- Que el formulario "Generar informe" y la ventana del PDF se vean como el prototipo V4.0.
- Que el PDF real (formato de Tornería Castro, importes y descuentos) sea el del backend: con los mocks siempre es el mismo archivo.
- La descarga con el nombre `fileName` desde la URL firmada de S3: se trae a un `blob:` (necesita que el bucket permita el pedido desde la app, CORS); si no, cae a un enlace directo y el navegador ignora `download`.

Nota del paso 2: los tests de los escenarios 23 (borrador sin botón) y 35 (ERP sin botón) pasan antes de la pantalla porque afirman una ausencia. Se vuelven a mirar al terminar el paso 5: tienen que seguir en verde con el botón presente para el EC.
