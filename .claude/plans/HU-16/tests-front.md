# Plan de tests del front — HU-16 Consultar historial de cotizaciones de una pieza

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

## Escenario → test

La numeración es la de `escenarios.md` (52 escenarios). Cada escenario va **una sola vez**
(`rules/frontend-tests.md`); varios escenarios que se ven en la misma pantalla comparten el test que los
recorre. Los que solo se ven en el backend (una regla que la pantalla no puede provocar con los mocks, una
escritura en la base) van con `—` y el motivo.

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › abre el historial desde la carga del ítem, en la fábrica de la solicitud | ✅ |
| 2 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › un grupo por pieza, ordenados por revisión y variante, con las cotizaciones de la más reciente a la más antigua | ✅ |
| 3 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › cada cotización muestra fecha, número, estado, ítem (cantidad y precio), dólar y observaciones | ✅ |
| 4 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › Adjudicado y No adjudicado | ✅ |
| 5 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › desvío de costo: "Sin desvío" | ✅ |
| 6 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › solo cotizaciones emitidas: sin borradores, con vencidas y no adjudicadas | ✅ |
| 7 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › "Ver" abre la cotización en solo lectura y "Volver" regresa al historial con la consulta | ✅ |
| 8 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › "Hoja de ruta" solo en la cotización con orden de trabajo | ✅ |
| 9 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › comparación del plano sin distinguir mayúsculas, espacios ni guiones | ✅ |
| 10 | — | Sin test: los mocks no tienen el mismo plano en otra fábrica; el filtro por fábrica es del backend y la pantalla siempre pide la de la solicitud | — |
| 11 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › pieza sin plano: se consulta por código interno | ✅ |
| 12 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › sin antecedentes: avisa que no hay cotizaciones anteriores y vuelve a la carga | ✅ |
| 13 | — | Sin test: "Usar como base" es de CU-17 (HU-17, DTC-5) y no se programa en esta HU (decisión pendiente, ver el plan) | — |
| 14 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › "Volver a la carga del ítem" conserva lo ya ingresado | ✅ |
| 15 | → | ya cubierto por `e2e/quotations/items/items.e2e.spec.ts` › "no entra a la carga ni a la edición de un ítem: Acceso denegado (esc. 75)": el historial se abre desde la carga del ítem, que el JT no alcanza | — |
| 16 | — | Sin test: la regla es del backend; la pantalla muestra lo que responde el endpoint y no puede provocarla con los mocks (agrupar todas las revisiones y variantes); el escenario 2 ve el resultado | — |
| 17 | — | Sin test: la regla es del backend; la pantalla muestra lo que responde el endpoint y no puede provocarla con los mocks (piezas distintas por variante); el escenario 2 ve el resultado | — |
| 18 | — | Sin test: la regla es del backend; la pantalla muestra lo que responde el endpoint y no puede provocarla con los mocks (código interno exacto); el escenario 11 ve el resultado | — |
| 19 | — | Sin test: la regla es del backend; la pantalla muestra lo que responde el endpoint y no puede provocarla con los mocks | — |
| 20 | — | Sin test: la regla es del backend; la pantalla muestra lo que responde el endpoint y no puede provocarla con los mocks | — |
| 21 | — | Sin test: la regla es del backend; la pantalla muestra lo que responde el endpoint y no puede provocarla con los mocks | — |
| 22 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › una pieza sin cotizaciones emitidas indica que no tiene | ✅ |
| 23 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › solo cotizaciones emitidas: sin borradores, con vencidas y no adjudicadas | ✅ |
| 24 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › solo cotizaciones emitidas: sin borradores, con vencidas y no adjudicadas | ✅ |
| 25 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › solo cotizaciones emitidas: sin borradores, con vencidas y no adjudicadas | ✅ |
| 26 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › solo cotizaciones emitidas: sin borradores, con vencidas y no adjudicadas | ✅ |
| 27 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › cada cotización muestra fecha, número, estado, ítem (cantidad y precio), dólar y observaciones | ✅ |
| 28 | — | Sin test: el acceso lo decide `canAccess()` con `MODULE_ROLES`; el escenario 15 cubre el mecanismo y no se repite por rol | — |
| 29 | — | Sin test: ídem 28 | — |
| 30 | — | Sin test: ídem 28 | — |
| 31 | — | Sin test: ídem 28 | — |
| 32 | — | Sin test: el `401` lo trata `shared/api` igual en todas las pantallas; no es propio de esta HU | — |
| 33 | — | Sin test: el botón "Consultar historial" está deshabilitado sin plano ni pieza elegida: la pantalla no manda la consulta sin `drawing` | — |
| 34 | — | Sin test: el campo del plano no deja escribir más de 60 caracteres | — |
| 35 | — | Sin test: ídem 34 | — |
| 36 | — | Sin test: la pantalla no manda parámetros que el contrato no declara | — |
| 37 | — | Sin test: el `factoryId` sale de la solicitud de la cotización, nunca lo escribe el usuario | — |
| 38 | — | Sin test: ídem 37 | — |
| 39 | — | Sin test: la regla es del backend; la pantalla muestra lo que responde el endpoint y no puede provocarla con los mocks (comparación completa, no parcial); la búsqueda parcial no se ofrece en pantalla | — |
| 40 | — | Sin test: la regla es del backend; la pantalla muestra lo que responde el endpoint y no puede provocarla con los mocks (acentos) | — |
| 41 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › un grupo por pieza, ordenados por revisión y variante, con las cotizaciones de la más reciente a la más antigua | ✅ |
| 42 | — | Sin test: la regla es del backend; la pantalla muestra lo que responde el endpoint y no puede provocarla con los mocks; la fila de un componente se ve igual que la de un ítem y la semilla no tiene un componente en una cotización emitida | — |
| 43 | — | Sin test: la regla es del backend; la pantalla muestra lo que responde el endpoint y no puede provocarla con los mocks | — |
| 44 | E2E | `e2e/quotations/part-history/part-history.e2e.spec.ts` › `[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza` › cada cotización muestra fecha, número, estado, ítem (cantidad y precio), dólar y observaciones | ✅ |
| 45 | — | Sin test: la pantalla no pagina; se ve en cualquier test con resultados | — |
| 46 | — | Sin test: la regla es del backend; la pantalla muestra lo que responde el endpoint y no puede provocarla con los mocks | — |
| 47 | — | Sin test: la regla es del backend; la pantalla muestra lo que responde el endpoint y no puede provocarla con los mocks | — |
| 48 | — | Sin test: la regla es del backend; la pantalla muestra lo que responde el endpoint y no puede provocarla con los mocks | — |
| 49 | — | Sin test: la regla es del backend; la pantalla muestra lo que responde el endpoint y no puede provocarla con los mocks (estado guardado) | — |
| 50 | — | Sin test: la regla es del backend; la pantalla muestra lo que responde el endpoint y no puede provocarla con los mocks (qué observaciones trae) | — |
| 51 | — | Sin test: el botón no manda un plano vacío; el `400` de plano solo con espacios o guiones lo cubre el backend | — |
| 52 | — | Sin test: ídem 51 | — |

Niveles: **E2E** Playwright contra los mocks (lo escribe el autor-e2e) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · 🔴 en rojo (antes de la pantalla) · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-e2e

- Archivo destino: `frontend/e2e/quotations/part-history/part-history.e2e.spec.ts`
- Etiqueta: `@sprint4` · Jira: `DTC-4` (subtarea de frontend `DTC-263`) · CU: `CU-16`
- Mocks de la feature: `frontend/src/features/parts/api/parts.mocks.ts` (el historial), `parts.db.ts` y `frontend/src/features/quotations/api/quotations.db.ts` (de donde sale)
- Usuarios de prueba por rol: EC → `fpaz` (o `dcastro`); el historial es solo `EC`
- Ruta nueva: ninguna. El historial se abre desde la carga del ítem (`/cotizar/borrador/:id/items/nuevo`) y "Ver" lleva al detalle `/cotizaciones/:id` (HU-15)
- Texto de la pantalla: el prototipo V4.0 — botón "Consultar historial", título "Historial de <plano>", columnas Fecha, Cotización, Ítem, Dólar, Desvío de costo, Observaciones, botones "Ver" y "Hoja de ruta", "Volver a la carga del ítem", "Esta pieza no tiene cotizaciones emitidas." y "No hay cotizaciones anteriores de <plano> en <fábrica>."

## Faltan en los mocks

El endpoint `GET /factories/{factoryId}/parts/history` (paso 1 del plan). La semilla de `quotations.db.ts` ya tiene cotizaciones emitidas (Cotizado, Vencido, Adjudicado y Adjudicado parcial) y un borrador de P-450 y de OXY-0001; el paso 1 verifica que alcance para los escenarios con test y suma solo lo que falte.

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 13 | 13 (13 en verde) |
| Escenarios con test (E2E) | 20 | 20 |
| Escenarios sin test (—) | 31 | 31 |
| Escenarios ya cubiertos (→) | 1 | 1 |

## Revisión manual

- Que la pantalla del historial (grupos, tabla, botones) se vea como el prototipo V4.0.
- Que "Consultar historial" y la línea "Historial: …" queden bien en el paso "Pieza" de la carga del ítem.
