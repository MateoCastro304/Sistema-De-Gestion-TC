# Plan de tests del front — HU-15 Consultar cotizaciones

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

## Escenario → test

Cada escenario va **una sola vez** (`rules/frontend-tests.md`). Los que solo se ven en el backend (una regla
que la pantalla no puede provocar con los mocks, una escritura en la base) van con `—` y el motivo.

Archivo único: `e2e/quotations/consult/consult.e2e.spec.ts`, con los `describe`
`[DTC-3][CU-15] Consultar cotizaciones: …` (listado y filtros, detalle y "Retomar", acceso).

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | `consult.e2e.spec.ts` › listado › consulta inicial: todas, con borradores, más reciente primero y las columnas | ✅ |
| 2 | E2E | ídem › filtros › por cliente (encargado) | ✅ |
| 3 | E2E | ídem › filtros › por fábrica | ✅ |
| 4 | E2E | ídem › filtros › por número de plano, parcial, todas las revisiones y sin distinguir mayúsculas, espacios ni guiones | ✅ |
| 5 | E2E | ídem › filtros › por código interno | ✅ |
| 6 | E2E | ídem › filtros › por estado | ✅ |
| 7 | E2E | ídem › filtros › por responsable (el que creó la cotización, no el asignado a la solicitud) | ✅ |
| 8 | E2E | ídem › filtros › por descripción | ✅ |
| 9 | E2E | ídem › filtros › por fechas con límites inclusivos | ✅ |
| 10 | E2E | ídem › filtros › rango invertido: avisa en el campo y no busca | ✅ |
| 11 | E2E | ídem › filtros › fábrica y estado combinados | ✅ |
| 12 | E2E | ídem › listado › sin resultados: "No hay cotizaciones para esos filtros." | ✅ |
| 13 | E2E | ídem › detalle › abre en solo lectura con solicitud, datos generales, ítems, condiciones, precios, estado y fechas | ✅ |
| 14 | E2E | ídem › detalle › "Retomar" de un borrador (EC) lleva a la carga del borrador | ✅ |
| 15 | E2E | ídem › detalle › sin "Retomar" en Cotizado, Vencido, Adjudicado y Adjudicado parcial | ✅ |
| 16 | E2E | ídem › detalle › el ERP no ve "Retomar" en un borrador | ✅ |
| 17 | E2E | ídem › acceso › el Jefe de Taller ve "Acceso denegado" | ✅ |

Niveles: **E2E** Playwright contra los mocks (lo escribe el autor-e2e) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · 🔴 en rojo (antes de la pantalla) · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-e2e

- Archivo destino: `frontend/e2e/quotations/consult/consult.e2e.spec.ts`
- Etiqueta: `@sprint3` · Jira: `DTC-3` (subtarea de frontend `DTC-243`) · CU: `CU-15`
- Mocks de la feature: `frontend/src/features/quotations/api/quotations.db.ts` y `quotations.mocks.ts`
- Usuarios de prueba por rol: EC → `fpaz` o `ogimenez`; ERP → `mrios`; EC y ERP → `dcastro`; JT → ver `e2e/support/session.ts`
- Ruta nueva: `/cotizaciones` (listado) y `/cotizaciones/:id` (detalle); `detail.quotation` ya está en `e2e/support/routes.ts`, falta `ROUTES.quotations`
- "Retomar" lleva a `/cotizar/borrador/:id` (`detail.quotationDraft`), que ya existe
- Texto de las pantallas: el prototipo V4.0 (filtros en vivo, "Limpiar filtros", error del rango "La fecha «hasta» es anterior a la fecha «desde».", sin resultados "No hay cotizaciones para esos filtros." con "Probá con otros filtros o limpialos.")

## Faltan en los mocks

Nada: el paso 1 agregó `GET /quotations` y `GET /quotation-responsibles`, y la semilla de `quotations.db.ts` ya tiene los datos de los 17 escenarios.

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 17 | 17 (17 en verde) |
| Escenarios sin test (—) | 0 | 0 |

## Revisión manual

- Que el listado y la pantalla de detalle se vean como el prototipo V4.0 (columnas, filtros, avisos por estado).
