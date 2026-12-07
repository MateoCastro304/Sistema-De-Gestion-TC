# Plan de tests del front — HU-14.3 Aplicar Condiciones Comerciales

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

Archivo: `e2e/quotations/commercial-conditions/commercial-conditions.e2e.spec.ts`, describe
`[DTC-229][CU-14.3] Aplicar condiciones comerciales` (abreviado `CC` abajo).

## Escenario → test

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | `CC` › carga completa: acepta la condición sugerida, descuento general, de ítem y seña; la vista previa y el resumen muestran 87.300,00 / 12.125,00 c/u / 135.800,00 / seña 40.740,00; recién al confirmar se envía el `PUT` con ese cuerpo y la cotización muestra las condiciones (COT-113-1) | ✅ |
| 2 | E2E | `CC` › la condición de pago de la fábrica viene sugerida con su ayuda, se modifica y queda la modificada (COT-113-1) | ✅ |
| 3 | E2E | `CC` › fábrica sin condición de pago: campo vacío con la ayuda "…no tiene condición de pago registrada: ingresala manualmente." y se registra la ingresada (COT-112-1) | ✅ |
| 4 | E2E | `CC` › condición de pago vacía o solo con espacios: "La condición de pago es obligatoria" y no se envía nada | ✅ |
| 5 | — | sin test en el navegador: el formulario siempre envía `paymentTerms`; el campo ausente solo se provoca contra la API (backend) | — |
| 6 | E2E | `CC` › descuento (general y de ítem) sin motivo: "El motivo del descuento es obligatorio" en cada uno y no se envía nada (cubre 6, 7 y 8) | ✅ |
| 7 | → | ya cubierto por `CC` › descuento sin motivo (esc. 6) | — |
| 8 | → | ya cubierto por `CC` › descuento sin motivo (esc. 6): motivo vacío es el caso de la pantalla | — |
| 9 | E2E | `CC` › sin descuentos ni seña: solo la condición de pago; el resumen dice "Sin descuento general" y "Sin seña" y el cuerpo no trae descuentos ni seña (COT-112-1, que además cubre 27 y 28) | ✅ |
| 10 | E2E | `CC` › porcentajes fuera de rango (0, 100, −5, 150) en descuento general, de ítem y seña: mensaje de rango en cada campo y no se envía nada (cubre 10, 11 y 12) | ✅ |
| 11 | → | ya cubierto por `CC` › porcentajes fuera de rango (esc. 10) | — |
| 12 | → | ya cubierto por `CC` › porcentajes fuera de rango (esc. 10) | — |
| 13 | E2E | `CC` › 0,01 y 99,99 se aceptan en los tres porcentajes | ✅ |
| 14 | E2E | `CC` › un porcentaje con tres decimales muestra el mensaje de rango (decisión del desarrollador, duda 5; texto del prototipo) | ✅ |
| 15 | E2E | `CC` › motivo sin porcentaje (general y de ítem): "Ingresá el porcentaje del descuento" (cubre 15 y 16) | ✅ |
| 16 | → | ya cubierto por `CC` › motivo sin porcentaje (esc. 15) | — |
| 17 | E2E | `CC` › cambiar un descuento recalcula la seña en la vista previa y al registrar | ✅ |
| 18 | E2E | `CC` › modificar el descuento de un ítem deja uno solo, con el porcentaje nuevo | ✅ |
| 19 | E2E | `CC` › "Quitar" el descuento general, el de un ítem y la seña: el cuerpo no los trae y la cotización queda sin ellos (cubre 19, 20 y 21) | ✅ |
| 20 | → | ya cubierto por `CC` › quitar (esc. 19) | — |
| 21 | → | ya cubierto por `CC` › quitar (esc. 19) | — |
| 22 | E2E | `CC` › primera vez: cancelar (o "Volver a editar" en el resumen) no envía nada y la cotización sigue "Sin condiciones comerciales registradas." | ✅ |
| 23 | E2E | `CC` › con condiciones anteriores, cancelar con cambios pide confirmación ("Se descartan los cambios y se conservan las condiciones comerciales anteriores.") y se conservan (COT-121-1). La parte "el `PUT` falla con `400`" queda sin test: el formulario no deja enviar un cuerpo inválido | ✅ |
| 24 | E2E | `CC` › sin ítems (COT-116-1): la opción de condiciones no está disponible y la URL de condiciones no muestra el formulario; nunca se envía el `PUT` (el `422` no se provoca desde la pantalla) | ✅ |
| 25 | → | ya cubierto por `CC` › carga completa (esc. 1): el ítem 2 lleva solo el descuento general | — |
| 26 | → | ya cubierto por `CC` › carga completa (esc. 1): el orden general → ítem se ve en el ítem 1 | — |
| 27 | → | ya cubierto por `CC` › sin descuentos ni seña (esc. 9, COT-112-1: 100.000 × 3 → 33.333,33 c/u, 99.999,99) | — |
| 28 | → | ya cubierto por `CC` › sin descuentos ni seña (esc. 9) con seña 30 % → 30.000,00 | — |
| 29 | — | sin test en el navegador: el historial es del backend (RN32) | — |
| 30 | → | ya cubierto por `CC` › modificar el descuento de un ítem (esc. 18) y quitar (esc. 19): reemplazo completo | — |
| 31 | — | sin test en el navegador: la pantalla solo ofrece los ítems de la cotización | — |
| 32 | — | sin test en el navegador: la pantalla tiene un solo descuento por ítem | — |
| 33 | E2E | `CC` › condición de pago y motivo admiten 200 caracteres y no dejan escribir el 201 (cubre 33, 34 y 35; decisión del desarrollador, duda 4) | ✅ |
| 34 | → | ya cubierto por `CC` › tope de 200 (esc. 33) | — |
| 35 | → | ya cubierto por `CC` › tope de 200 (esc. 33) | — |
| 36 | E2E | `CC` › una cotización emitida (COT-120-1) no ofrece cargar condiciones y su URL de condiciones no muestra el formulario | ✅ |
| 37 | E2E | `CC` › cotización inexistente: "No encontramos la cotización que buscabas." | ✅ |
| 38 | E2E | `CC` › sin el rol EC (`mrios` ERP, `rsanchez` JT, `gtorres` ER, `lbenitez` AT, `wcastro` AS): Acceso denegado en la URL de condiciones (cubre 38 y 39) | ✅ |
| 39 | → | ya cubierto por `CC` › sin el rol EC (esc. 38) | — |
| 40 | → | ya cubierto por `CC` › carga completa (esc. 1), con `fpaz` (EC) | — |
| 41 | → | ya cubierto por `e2e/auth/session.e2e.spec.ts` (la sesión vencida es igual en toda la app) | — |
| 42 | → | ya cubierto por `CC` › carga completa (esc. 1): la cotización muestra lo que devolvió el `PUT` | — |

Niveles: **E2E** Playwright contra los mocks (lo escribe el autor-e2e) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · 🔴 en rojo (antes de la pantalla) · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-e2e

- Archivo destino: `frontend/e2e/quotations/commercial-conditions/commercial-conditions.e2e.spec.ts`
- Etiqueta: `@sprint3` · Jira: `DTC-229` · CU: `CU-14.3`
- Mocks de la feature: `frontend/src/features/quotations/api/quotations.mocks.ts`, `quotations.db.ts`;
  solicitudes en `frontend/src/features/requests/api/requests.db.ts`
- Usuarios de prueba por rol: EC → `fpaz`; ERP → `mrios`; JT → `rsanchez`; ER → `gtorres`; AT → `lbenitez`;
  AS → `wcastro` (`e2e/support/session.ts`)
- Ruta nueva: `/cotizar/borrador/:id/condiciones` (agregar `commercialConditions(id)` a `detail` en
  `e2e/support/routes.ts`). Se entra con "Cargar condiciones" / "Editar condiciones" desde la carga del
  borrador (`/cotizar/borrador/:id`)
- Datos de la semilla (ids de cotización por orden de la semilla): 1 = COT-121-1 Borrador con "Cheque a 60
  días" registrada · 2 = COT-120-1 Cotizado · 3 = COT-120-2 Borrador sin condiciones · 7 = COT-116-1 Borrador
  sin ítems · **8 = COT-113-1** Borrador de EDASA ("30 días fecha factura"), sin condiciones, ítem 1 costo
  100.000 × 1 e ítem 2 costo 50.000 × 4 · **9 = COT-112-1** Borrador de Metalúrgica Tecnovial (sin condición
  de pago), sin condiciones, un ítem costo 100.000 × 3
- Decisiones del desarrollador que fijan textos: porcentaje con tres decimales → mensaje de rango; condición
  de pago y motivo con tope de 200 (el campo no deja escribir más); solo espacios = vacía

## Faltan en los mocks

Nada (autor-e2e, 2026-12-06).

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 24 (20 + 4 roles más en el de permisos) | 24 |
| Escenarios sin test (—) | 4 (5, 29, 31 y 32), más la parte del `400` del 23 | 4, más la parte del `400` del 23 |

## Rojo antes de la pantalla (paso 2)

18 en rojo: 17 esperan el botón "Cargar/Editar condiciones" (todavía no existe) y el del esc. 37 espera "No encontramos la cotización que buscabas." en la ruta nueva. 6 pasan desde ya y siguen valiendo con la pantalla: el del esc. 36 (aserciones negativas sobre una cotización emitida) y los 5 de permisos (la guardia de `/cotizar` ya deniega).

Selectores tomados del prototipo que la pantalla tiene que respetar: los "Porcentaje" y "Motivo" se distinguen por orden (general, ítem 1, ítem 2); la seña es "Porcentaje de seña"; sin ítems, "Cargar condiciones" con `disabled`; tope con `maxLength` (el test escribe tecla por tecla).

## Revisión manual

- Pendiente del desarrollador (no se pudo tomar la captura: permiso denegado). Comparar con el prototipo la pantalla de condiciones, el resumen "Confirmar condiciones" y la
  sección de condiciones de la carga del borrador.

## Ajuste al prototipo 3.2 (2026-12-07)

Siguen siendo 24 tests.
- Esc. 1 y 9: el resumen se verifica con las filas de la 3.2 (ítems con "N u. × precio" y su descuento propio, descuento general y por ítem, total de descuentos, seña en recuadro).
- Esc. 18: la tabla del borrador muestra "Desc. − N %" en el ítem con descuento propio.

Verificación completa: 155/155.
