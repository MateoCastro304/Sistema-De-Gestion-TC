# Plan de tests del front — HU-14 Registrar Cotización

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

Archivo: `e2e/quotations/quotations/quotations.e2e.spec.ts` (en la tabla, `spec`). Describe:
`[DTC-1][CU-14] Registrar cotización` con `@sprint3`.

**Estado final (2026-12-06):** 29 tests E2E de la HU en verde; `verificar.mjs --front` 131/131. Escenarios sin test del front: los marcados `—` (backend, otra HU o revisión manual).

## Escenario → test

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | `spec` › crear la cotización de una solicitud Pendiente: queda en Borrador, con el EC como responsable, y la solicitud pasa a En cotización | ✅ |
| 2 | → | ya cubierto por el test del escenario 1 (se crea sin observaciones) | — |
| 3 | E2E | `spec` › cotizar una solicitud asignada a otro EC: avisa y quedás como responsable | ✅ |
| 4 | E2E | `spec` › segunda cotización de una solicitud En cotización: se numera con el siguiente número | ✅ |
| 5 | E2E | `spec` › el número de un borrador eliminado no se reutiliza | ✅ |
| 6 | — | sin test en el navegador: la concurrencia la resuelve el backend | — |
| 7 | E2E | `spec` › una solicitud Concretada no admite nuevas cotizaciones: solo el aviso (esc. 7) | ✅ |
| 8 | E2E | `spec` › una solicitud Desestimada no admite nuevas cotizaciones: solo el aviso (esc. 8, COT-115) | ✅ |
| 9 | E2E | `spec` › datos generales vacíos: marca los campos y no crea la cotización | ✅ |
| 10 | → | ya cubierto por el test del escenario 9 | — |
| 11 | E2E | `spec` › valor del dólar y plazo inválidos: marca los campos y no crea la cotización | ✅ |
| 12 | → | ya cubierto por el test del escenario 11 (dólar con 3 decimales) | — |
| 13 | → | ya cubierto por el test del escenario 9 | — |
| 14 | → | ya cubierto por el test del escenario 11 | — |
| 15 | → | ya cubierto por el test del escenario 11 (plazo de 366, decisión 1-2 del desarrollador) | — |
| 16 | — | sin test en el navegador: el campo no deja escribir más de 1000 caracteres (revisión manual) | 👀 |
| 17 | — | sin test en el navegador: el desplegable solo ofrece ARS y USD | — |
| 18 | — | sin test en el navegador: la pantalla solo envía la solicitud que ya cargó | — |
| 19 | → | ya cubierto por los tests de los escenarios 9 y 11 (no se crea y la solicitud no cambia) | — |
| 20 | — | sin test propio: la sesión vencida la cubren los tests de sesión del Sprint 2 (`e2e/auth/`) | — |
| 21 | E2E | `spec` › sin el rol EC no se puede cotizar ni cargar un borrador (ERP y JT: Acceso denegado) | ✅ |
| 22 | E2E | `spec` › retomar un borrador con ítems muestra todo lo registrado | ✅ |
| 23 | E2E | `spec` › salir de la carga deja la cotización en Borrador | ✅ |
| 24 | — | sin test en esta HU: el detalle de solo lectura para el ERP es de HU-15 | — |
| 25 | — | sin test en el navegador: el flujo no lleva a una cotización inexistente | — |
| 26 | — | sin test en el navegador: el id lo arma la app | — |
| 27 | — | ídem 20 | — |
| 28 | → | ya cubierto por el test del escenario 21 (JT) | — |
| 29 | E2E | `spec` › modificar los datos generales de un borrador: la moneda no se edita y el número no cambia | ✅ |
| 30 | → | ya cubierto por el test del escenario 29 (moneda bloqueada) | — |
| 31 | E2E | `spec` › guardar los datos generales sin cambios no llama a la API ni avisa (decisión 4 del desarrollador) | ✅ |
| 32 | E2E | `spec` › datos generales inválidos al modificar: marca los campos y no guarda | ✅ |
| 33 | E2E | `spec` › cambiar el valor del dólar de un borrador con ítems no cambia el precio final (también lo mira el test del escenario 29) | ✅ |
| 34 | — | sin test en el navegador: el historial no existe en la pantalla | — |
| 35 | E2E | `spec` › una cotización emitida no ofrece modificar, eliminar ni emitir | ✅ |
| 36 | — | ídem 25 | — |
| 37 | — | ídem 26 | — |
| 38 | — | ídem 20 | — |
| 39 | → | ya cubierto por el test del escenario 21 | — |
| 40 | → | ya cubierto por el test del escenario 41 (fpaz elimina un borrador de dcastro) | — |
| 41 | E2E | `spec` › eliminar el único borrador: la solicitud vuelve a Pendiente | ✅ |
| 42 | E2E | `spec` › eliminar un borrador que no es el único: la solicitud sigue En cotización | ✅ |
| 43 | → | ya cubierto por el test del escenario 5 | — |
| 44 | → | ya cubierto por el test del escenario 35 | — |
| 45 | — | ídem 25 | — |
| 46 | — | ídem 26 | — |
| 47 | — | ídem 20 | — |
| 48 | → | ya cubierto por el test del escenario 21 | — |
| 49 | — | sin test en el navegador: el borrado de piezas y vínculos es del backend | — |
| 50 | E2E | `spec` › emitir el viernes 20/11/2026 con 7 días hábiles: vence el martes 01/12/2026 y pasa a Cotizado | ✅ |
| 51 | — | sin test en el navegador: el cálculo del vencimiento es del backend (el front muestra `expiresAt`) | — |
| 52 | → | ya cubierto por el test del escenario 50 | — |
| 53 | E2E | `spec` › emitir sin ítems no se permite | ✅ |
| 54 | E2E | `spec` › emitir sin condición de pago no se permite y lo indica | ✅ |
| 55 | → | ya cubierto por el test del escenario 53 (prevalece el aviso de ítems) | — |
| 56 | → | ya cubierto por el test del escenario 35 | — |
| 57 | — | ídem 25 | — |
| 58 | — | ídem 26 | — |
| 59 | — | ídem 20 | — |
| 60 | → | ya cubierto por el test del escenario 21 | — |
| 61 | — | sin test en el navegador: el recálculo es del backend | — |
| 62 | E2E | `spec` › al cotizar se ven los datos y la documentación de la solicitud | ✅ |
| 63 | E2E | `spec` › solicitud sin número de pedido ni documentación: avisa y permite cargar | ✅ |
| 64 | E2E | `spec` › propone el valor del dólar de la API y 7 días hábiles, y se pueden cambiar | ✅ |
| 65 | E2E | `spec` › sin el valor del dólar de la API, el campo queda vacío y avisa | ✅ |
| 66 | E2E | `spec` › cancelar antes de confirmar no crea la cotización | ✅ |
| 67 | E2E | `spec` › no confirmar la eliminación conserva el borrador | ✅ |
| 68 | E2E | `spec` › no confirmar la emisión deja la cotización en Borrador | ✅ |

Niveles: **E2E** Playwright contra los mocks (lo escribe el autor-e2e) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · ✅ en rojo (antes de la pantalla) · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-e2e

- Archivo destino: `frontend/e2e/quotations/quotations/quotations.e2e.spec.ts`
- Etiqueta: `@sprint3` · Jira: `DTC-1` · CU: `CU-14`
- Mocks de la feature: `src/features/quotations/api/quotations.{db,mocks}.ts`,
  `src/features/requests/api/requests.{db,mocks}.ts`; el valor del dólar, `GET /exchange-rate` de
  `src/features/catalogs/process-types/api/process-types.mocks.ts` (caído con la clave
  `castro-mock-exchange-rate-down` en `localStorage`)
- Usuarios de prueba por rol: EC → `fpaz` (Federico Paz) · otro EC → `dcastro` (ERP + EC, Daniel Castro) ·
  ERP → `mrios` · JT → `rsanchez`
- Rutas nuevas: `/cotizar/<requestId>` (datos generales de una cotización nueva) y
  `/cotizar/borrador/<quotationId>` (carga del borrador). "Cancelar", "Salir" y eliminar llevan al detalle de
  la solicitud, `/solicitudes/<requestId>`, que hace HU-13: hasta entonces se verifica la URL, no la pantalla
- Fecha: el escenario 50 fija el reloj del navegador en el viernes 20/11/2026 (Córdoba)
- Semilla (la del prototipo): solicitudes COT-114 a COT-123 (Pendiente 123, 122 sin pedido ni archivos;
  En cotización 121, 120, 116; Concretada 119; Desestimada 115). Cotizaciones: COT-121-1 Borrador de fpaz con
  1 ítem **y condición de pago** (agregada a la semilla del prototipo para poder emitir sin HU-14.3),
  COT-120-1 Cotizado, COT-120-2 Borrador de fpaz con ítems sin condición de pago, COT-116-1 Borrador de
  dcastro sin ítems, única de su solicitud

## Faltan en los mocks

Nada (informe del autor-e2e, 2026-12-06). Los tests dependen de: ids de cotización 1 = COT-121-1, 2 = COT-120-1, 3 = COT-120-2, 7 = COT-116-1; `lastSequence` de las solicitudes; COT-114 asignada a dcastro.

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 26 | 29 (el de Acceso denegado se partió en uno por usuario, ERP y JT; el escenario 8 tiene su test desde la revisión) |
| Escenarios cubiertos por otro test (→) | 20 | 19 |
| Escenarios sin test (—) | 22 | 22 |

## Revisión manual

- Escenario 16: el campo "Observaciones" no deja escribir más de 1000 caracteres.
