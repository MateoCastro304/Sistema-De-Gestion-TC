# Plan de tests del front — HU-62 Registrar Desestimación de Solicitud de Cotización

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

`escenarios.md` está escrito desde la API y es del 17/12, antes de D-127 (el contrato quitó
`dismissal.deletedQuotationCodes` ese mismo día). Las filas que piden ese campo quedan superadas por el
contrato vigente.

Archivo: `e2e/requests/quotation-requests/quotation-requests.e2e.spec.ts` (el de la feature). Los de esta HU
van en `describe` nuevos `[DTC-231][CU-62] …` con `@sprint4`. El reloj **no** se fija: las cotizaciones que
deciden si se puede desestimar tienen fechas relativas a hoy (COT-108 a COT-111 y COT-118-2).

## Escenario → test

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | › `[DTC-231][CU-62] Desestimar solicitud` › el EC desestima COT-123 (Pendiente): aviso "Solicitud COT-123 desestimada.", estado Desestimada, aviso con fecha, usuario y motivo, y sin acciones | ✅ |
| 2 | E2E | › … › desestimar COT-121 elimina su borrador: el aviso lo nombra ("Se eliminó el borrador COT-121-1.") y ya no figura en Cotizaciones | ✅ |
| 3 | — | sin test en el navegador: qué piezas se borran es del backend; la pantalla no muestra las piezas de la solicitud (el mock lo hace, RN47) | — |
| 4 | E2E | › `[DTC-231][CU-62] No se puede desestimar` › con una cotización Cotizada vigente (COT-111) muestra "No se puede desestimar" con la cotización y "Entendido", sin pedir motivo | ✅ |
| 5 | E2E | › … › con una adjudicada (COT-118: Adjudicado parcial y Cotizado vigente) muestra el motivo de adjudicada y las dos cotizaciones | ✅ |
| 6 | E2E | › `[DTC-231][CU-62] Desestimar solicitud` › con todas vencidas (COT-117) se desestima y COT-117-1 sigue Vencido | ✅ |
| 7 | E2E | › … › sin motivo marca "Ingresá el motivo de la desestimación" y no desestima (también con solo espacios) | ✅ |
| 8 | E2E | › … › la confirmación advierte que es definitiva, lista el borrador que se elimina y la vencida que se conserva (COT-120) | ✅ |
| 9 | E2E | › … › "Cancelar" no cambia nada: la solicitud y su borrador quedan como estaban | ✅ |
| 10 | E2E | › … › si falla al registrar avisa que no se guardó ningún cambio, la solicitud queda igual y se puede reintentar (clave `castro-mock-dismissal-failure`) | ✅ |
| 11 | → | ya cubierto por `› [DTC-252][CU-67] Acciones según el estado › una solicitud Desestimada muestra fecha, usuario y motivo, y no ofrece acciones`; el test del escenario 1 lo repite después de desestimar | — |
| 12 | → | ya cubierto por `› [DTC-252][CU-67] Acciones según el estado ›` "una solicitud Concretada…" y "una solicitud Desestimada…" (sin "Desestimar") | — |
| 13 | E2E | › `[DTC-231][CU-62] Desestimar solicitud` › el historial suma "Desestimada" con el usuario, la fecha y hora y el motivo | ✅ |
| 14 | → | ya cubierto por `› [DTC-252][CU-67] Acciones según el estado › el ERP ve "Modificar" deshabilitado (a futuro) y no ve "Cotizar" ni "Desestimar"` | — |
| 15 | → | ídem 14 (es el mismo escenario visto desde la API) | — |
| 16 | → | cubierto por el test del escenario 5 (COT-118-1 es Adjudicado parcial) | — |
| 17 | E2E | › `[DTC-231][CU-62] Desestimar solicitud` › una Cotizada cuyo vencimiento ya pasó no impide desestimar y se conserva como está (COT-120-1) | ✅ |
| 18 | E2E | › `[DTC-231][CU-62] No se puede desestimar` › una Cotizada que vence hoy cuenta como vigente (COT-108) | ✅ |
| 19 | — | superado por D-127: `dismissal` ya no trae `deletedQuotationCodes` | — |
| 20 | → | `at`, `reason` y `by`: cubierto por el test del escenario 1 (el aviso los muestra). `deletedQuotationCodes`: superado por D-127 | — |
| 21 | E2E | › `[DTC-231][CU-62] Desestimar solicitud` › el historial ya no muestra la creación del borrador eliminado (COT-121-1) | ✅ |
| 22 | — | sin test en el navegador: los archivos de una pieza eliminada son del backend; la pantalla no los muestra | — |
| 23 | → | los demás roles no entran al detalle (`MODULE_ROLES.quotationRequests`): ya cubierto por el acceso denegado de HU-67 | — |
| 24 | — | sin test propio: el 401 lo trata la sesión para todas las pantallas (`e2e/auth/session.e2e.spec.ts`) | — |
| 25 | → | ya cubierto por HU-67 (id que no existe: "No se encontró la solicitud de cotización.") | — |
| 26 | → | ya cubierto por HU-67 (id que no es un número) | — |
| 27 | → | cubierto por el test del escenario 7 | — |
| 28 | E2E | › `[DTC-231][CU-62] Desestimar solicitud` › el motivo admite hasta 500 caracteres: no deja escribir más y con 500 desestima | ✅ |
| 29 | → | cubierto por el test del escenario 28 | — |

Además, el autor-e2e **actualiza** el test de HU-67 `el EC ve "Cotizar" sin cotizaciones o "+ Nueva
cotización" con cotizaciones, y "Desestimar" deshabilitado (HU-62)`: desde esta HU "Desestimar" está
habilitado.

Niveles: **E2E** Playwright contra los mocks (lo escribe el autor-e2e) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · 🔴 en rojo (antes de la pantalla) · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-e2e

- Archivo destino: `frontend/e2e/requests/quotation-requests/quotation-requests.e2e.spec.ts` (describe nuevos)
- Etiqueta: `@sprint4` · Jira: `DTC-231` · CU: `CU-62`
- Mocks de la feature: `frontend/src/features/requests/api/requests.mocks.ts`, `requests.db.ts`;
  cotizaciones en `frontend/src/features/quotations/api/quotations.db.ts`
- Usuarios de prueba por rol: EC → `fpaz` (o `dcastro`); ERP → `mrios`
- Ruta nueva: ninguna (la acción vive en `/solicitudes/:id`)
- Textos: prototipo V4.0, `modalDesestimar` (buscar "No se puede desestimar" y "Desestimar solicitud") y el
  contrato §3.11 `POST …/dismissal`

## Faltan en los mocks

Nada (autor-e2e, 2026-12-21).

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 14 nuevos + 1 de HU-67 actualizado | 14 nuevos + 1 de HU-67 actualizado |
| Escenarios sin test (—) | 5 (3, 19, 22, 24 y el 20 en parte) | 5 (3, 19, 22, 24 y el 20 en parte) |

## Revisión manual

- El modal en celular (ancho de la lista de cotizaciones).
- El aviso cuando la API responde 409 NOT_DISMISSABLE recién al confirmar (otra persona emitió o adjudicó mientras tanto): sin test, porque los mocks no cambian entre abrir el modal y confirmar. Usa el texto del prototipo (revisión, paso 8.1).
