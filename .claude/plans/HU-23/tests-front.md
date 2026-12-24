# Plan de tests del front — HU-23 Registrar Orden de Compra

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

Archivo de todos los E2E: `e2e/quotations/purchase-order/purchase-order.e2e.spec.ts` (abajo, "spec"). El
describe es `[DTC-10][CU-23] Registrar orden de compra`. La pantalla se abre por URL
(`/cotizaciones/:id/orden-de-compra`): el botón del detalle de la cotización es de la HU-15, que todavía no
existe (decisión del desarrollador, 2026-12-17).

## Escenario → test

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | spec › formal con número, fecha y documento, los dos ítems: total 135.800,00, aviso "Orden de compra registrada. COT-x pasó a Adjudicado y se crearon las órdenes de trabajo OT-…, OT-…." y va al detalle `/cotizaciones/:id` | ✅ |
| 2a | E2E | spec › una cotización que no está Cotizada no muestra el formulario y va a su detalle (parametrizado: Borrador, Vencido, Adjudicado, Adjudicado parcial) | ✅ |
| 2b | E2E | ídem 2a (Vencido) | ✅ |
| 2c | E2E | ídem 2a (Adjudicado) | ✅ |
| 2d | E2E | ídem 2a (Adjudicado parcial) | ✅ |
| 3 | — | sin test en el navegador: el estado inicial de la OT no se ve en esta pantalla (lo muestran el detalle de la cotización, HU-15, y el de la OT, HU-19); lo decide la API y el mock lo calcula | — |
| 4 | — | ídem 3 (material en un componente) | — |
| 5 | E2E | spec › adjudicación parcial: se destilda el ítem 2; el resumen dice "pasa a Adjudicado parcial" y el aviso nombra el ítem 2; el aviso final dice "Adjudicado parcial" | ✅ |
| 5b | → | ya cubierto por spec › 2a (Adjudicado parcial): no se ofrece de nuevo el formulario | — |
| 6a | E2E | spec › un conjunto se muestra como un solo ítem de primer nivel ("conjunto con 2 componentes"), sin filas para sus componentes | ✅ |
| 6b | — | sin test en el navegador: la pantalla solo manda ítems de primer nivel; lo valida la API | — |
| 6c | — | ídem 6b (ítem de otra cotización) | — |
| 6d | — | ídem 6b (ítem repetido) | — |
| 7a | E2E | spec › sin ítems tildados: "Tiene que adjudicarse al menos un ítem" y no se abre el resumen | ✅ |
| 7b | — | sin test en el navegador: la pantalla siempre manda `items`; lo valida la API | — |
| 8 | E2E | spec › el precio pactado se precarga con el precio unitario cotizado, descuentos incluidos (12.125,00) | ✅ |
| 9 | E2E | spec › ajuste a 12.000,00 con observaciones: total del ítem 48.000,00, de la orden 135.300,00, la ayuda "El ajuste queda en la orden de compra…" y se registra | ✅ |
| 10a | E2E | spec › precio ajustado sin observaciones: "Ajustaste un precio: las observaciones son obligatorias para justificarlo" | ✅ |
| 10b | E2E | spec › precio ajustado con observaciones de solo espacios: el mismo mensaje | ✅ |
| 11a | E2E | spec › precio pactado 0: "Tiene que ser un número mayor a 0 (hasta dos decimales)" | ✅ |
| 11b | E2E | spec › precio pactado negativo: el mismo mensaje | ✅ |
| 11c | E2E | spec › precio pactado con tres decimales: el mismo mensaje | ✅ |
| 11d | E2E | spec › precio pactado vacío: "Ingresá el precio pactado" | ✅ |
| 12 | → | ya cubierto por spec › 2a (Adjudicado): una cotización adjudicada no ofrece el formulario, así que no hay forma de cambiar el precio | — |
| 13 | E2E | spec › informal: sin campo de número, la referencia "OCI-COT-x" en el aviso y en el resumen, se registra sin documento | ✅ |
| 13b | E2E | spec › informal con documento opcional: se registra | ✅ |
| 13c | — | sin test en el navegador: en informal la pantalla no muestra el número y manda `number: null` | — |
| 14a | E2E | spec › formal sin número: "Ingresá el número de la orden de compra" | ✅ |
| 14b | E2E | spec › formal sin documento: "Adjuntá el documento de la orden de compra" | ✅ |
| 14c | E2E | spec › sin fecha: "Ingresá la fecha de la orden de compra" | ✅ |
| 14d | E2E | spec › formal sin número, fecha ni documento: los tres mensajes y el aviso "Revisá los datos marcados: la orden de compra no se registró." | ✅ |
| 14e | E2E | spec › el número no admite más de 60 caracteres y las observaciones más de 1000 (el campo no deja escribir más; límites del contrato) | ✅ |
| 14f | — | sin test en el navegador: el tipo lo fija el segmentado "Formal / Informal" | — |
| 15a | E2E | spec › fecha anterior a la emisión: "La fecha es inválida: tiene que estar entre el dd/mm/aaaa (emisión de la cotización) y hoy" | ✅ |
| 15b | E2E | spec › fecha posterior a hoy: el mismo mensaje | ✅ |
| 15c | E2E | spec › fecha igual a la emisión: se acepta | ✅ |
| 15d | → | ya cubierto por spec › 1 (la fecha propuesta es hoy y se registra) | — |
| 16a | E2E | spec › documento "orden.doc": "«orden.doc» no es un formato admitido: subí un PDF, XLSX, JPG o PNG." y conserva los demás datos | ✅ |
| 16b | E2E | spec › documento de más de 50 MB: "«orden.pdf» pesa NN,N MB: el máximo es 50 MB." y conserva los demás datos | ✅ |
| 16c | — | sin test en el navegador: la frontera exacta de 50 MB la valida la API; la pantalla usa el mismo límite | — |
| 16d | — | sin test en el navegador: nombre, tamaño 0 y tipo MIME los arma el navegador; lo valida la API | — |
| 17 | E2E | spec › Cotizada con el vencimiento ya pasado: "La cotización está vencida" con "La oferta de COT-x venció el … Si el cliente sigue interesado, el Encargado de Cotización puede recotizarla."; "Entendido" va al detalle | ✅ |
| 17b | E2E | spec › Cotizada que vence hoy: muestra el formulario | ✅ |
| 17c | — | sin test en el navegador: el pedido de subida sobre una cotización no vigente lo rechaza la API; la pantalla no llega a pedirlo (17, 2a) | — |
| 18 | — | sin test en el navegador: el estado de la solicitud no se ve en esta pantalla (detalle de la solicitud, HU-67); lo calcula la API y el mock (RN45) | — |
| 19 | — | ídem 18 | — |
| 19b | — | ídem 18 | — |
| 20 | E2E | spec › "Registrar orden de compra" abre el resumen (orden, fecha, ítems adjudicados, total, a qué estado pasa) con el aviso de orden única y precios fijos; la API se llama recién al confirmar | ✅ |
| 21 | E2E | spec › "Cancelar" sin cambios va al detalle; con cambios, "Salir sin registrar" ("Seguir cargando" conserva los datos; "Salir" va al detalle sin registrar) | ✅ |
| 21b | — | sin test en el navegador: proceso programado de la API | — |
| 22 | E2E | spec › falla al registrar (switch del mock): "No se pudo registrar la orden de compra. No se guardó ningún cambio: intentá de nuevo.", los datos quedan cargados y reintentar registra | ✅ |
| 22b | — | sin test en el navegador: concurrencia de la API | — |
| 23a | E2E | spec › el EC abre la URL: "Acceso denegado" | ✅ |
| 23b | E2E | spec › JT, AT, ER y AS abren la URL: "Acceso denegado" (parametrizado) | ✅ |
| 23c | — | sin test en el navegador: los 403 de la subida los da la API | — |
| 24 | — | sin test en el navegador: sin sesión va al ingreso, lo prueban los E2E de sesión (`e2e/auth/`) | — |
| 25 | — | sin test en el navegador: una cotización que no existe sigue el comportamiento general de la feature (el de `QuotationDraftPage`) | — |
| 26 | — | sin test en el navegador: el id de la URL lo arma la pantalla; lo valida la API | — |
| 27 | → | ya cubierto por spec › 1 (sube el documento antes de registrar) | — |
| 27b | — | sin test en el navegador: comportamiento de la API | — |
| 28 | → | ya cubierto por spec › 1 (confirma la subida) | — |
| 28b | — | sin test en el navegador: comportamiento de la API | — |
| 28c | — | ídem 28b | — |
| 28d | — | ídem 28b | — |
| 28e | — | ídem 28b | — |
| 29 | — | sin test en el navegador: la pantalla sube y confirma el documento antes de registrar; lo valida la API | — |
| 30 | → | ya cubierto por spec › 1 | — |
| 31 | E2E | spec › "Entrega pactada" de cada ítem = fecha de la orden + plazo en días hábiles, y cambia al cambiar la fecha | ✅ |
| 32 | — | sin test en el navegador: el precio pactado congelado se ve en el detalle (HU-15); lo garantiza la API | — |
| 33 | — | sin test en el navegador: la versión por rol la arma la API (el mock ya la distingue) | — |

Niveles: **E2E** Playwright contra los mocks (lo escribe el autor-e2e) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · ✅ en rojo (antes de la pantalla) · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-e2e

- Archivo destino: `frontend/e2e/quotations/purchase-order/purchase-order.e2e.spec.ts`
- Etiqueta: `@sprint4` · Jira: `DTC-10` · CU: `CU-23`
- Mocks de la feature: `frontend/src/features/quotations/api/quotations.db.ts` y `quotations.mocks.ts`
  (semilla de cotizaciones Cotizadas con fechas relativas a hoy; switch de falla en `localStorage`; ver el
  paso 1)
- Usuarios de prueba por rol: ERP → `mrios`; EC → `fpaz`; JT → `rsanchez`; AT → `lbenitez`; ER → `gtorres`;
  AS → `wcastro` (`e2e/support/session.ts`)
- Ruta nueva: `/cotizaciones/:id/orden-de-compra`. El detalle `/cotizaciones/:id` no existe todavía: después
  de registrar, "Volver", "Cancelar" o "Entendido" se espera **la URL** del detalle, no su contenido
- Los E2E no fijan el reloj: las fechas se calculan desde hoy (Córdoba), como la semilla

## Faltan en los mocks

Nada (autor-e2e, paso 2).

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Filas de `escenarios.md` | 70 (el analista informó 79; la tabla tiene 70 filas) | 70 |
| Escenarios con E2E | 36 (el autor puede parametrizar 2a-2d y 23b) | 36 tests (2a-2d en uno; 23b en 4; 11a-11c en 3) |
| Escenarios sin test (—) | 28 | 28 |
| Ya cubiertos (→) | 6 | 6 |

## Segunda parte: la orden en el detalle de la cotización (2026-12-24)

El detalle de la HU-15 ya existe, así que el escenario 2 y la vuelta del 1 se prueban ahí. Mismo spec, describe
"La orden de compra en el detalle de la cotización". En verde desde el paso 12.

| Escenario | Test | Estado |
| --- | --- | --- |
| 2 | en una Cotizada, sin tarjeta ni etiquetas, y el botón lleva al registro | ✅ |
| 2 | sin botón en Borrador, Vencido, Adjudicado ni Adjudicado parcial | ✅ |
| 17 | en una Cotizada con la oferta vencida, el botón abre "La cotización está vencida" | ✅ |
| 1 | registra una formal desde el detalle, ve la tarjeta con sus OT y descarga el documento | ✅ |
| 9, 13 | informal con precio ajustado: la tarjeta muestra las "Observaciones" | ✅ |
| 13 | informal sin documento: "Referencia interna" y "Sin documento" | ✅ |
| 5 | parcial: "Adjudicado" / "No adjudicado" por ítem | ✅ |
| 1 | tabla de OT con las demoradas; el número lleva a su detalle | ✅ |
| 23 | EC: sin botón en una Cotizada | ✅ |
| 1 | EC: los números de OT son texto, sin enlace | ✅ |
| — (RN49) | "Historial de estados", del más reciente al más antiguo | ✅ |

## Revisión manual

- Que la pantalla se vea como el prototipo V4.0 (encabezado, tarjetas "Orden de compra" e "Ítems a adjudicar",
  costado "Resumen"), con captura comparada antes del corte del paso 5. 👀 Hecha: coincide (miga de pan, foto de la prensa, tarjetas, tabla y resumen).

## Estado final

36/36 E2E en verde (`verificar.mjs --front --rapido --e2e e2e/quotations/purchase-order`). En la suite completa (paso 6), 288/292: los 4 que fallan son de HU-13 y ya fallaban antes de esta HU.
