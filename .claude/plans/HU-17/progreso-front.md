# Progreso del front — HU-17 Registrar Ítem a partir de Cotización Anterior

Estado: cerrada
Plan aprobado: sí (2026-12-27; pasos 1 a 3 el 2026-12-21)
Rama: feature/DTC-5-register-item-from-previous-quote-frontend
HU: `docs/dominio/historias-de-usuario/sprint4/hu-17-registrar-item-a-partir-de-cotizacion-anterior.md` (Jira: DTC-5)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`
Feature: `frontend/src/features/quotations/` · E2E: `frontend/e2e/quotations/item-base/` · `@sprint4`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests E2E (frontend/e2e/) quedan reservados al autor-e2e (hook guardia, G13).
  - escenarios.md es el mismo que usa la HU de backend: si ya existe, se reutiliza.
-->

## Pasos

Pasos 1 a 3: plan parcial, hecho mientras HU-16 (DTC-4) no estaba. Pasos 4 a 9: lo que falta, planificado el
2026-12-27 con HU-16 ya en `develop` (sin "Usar como base").

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Mocks al día con el contrato: `active` en el material y los proveedores de `GET /quotations/:id` (D-105) y cotizaciones emitidas que sirvan de base | `features/quotations/types/quotation.ts`, `features/quotations/api/quotations.db.ts`, `features/parts/api/parts.db.ts` (ajuste aprobado: P-710 y sus componentes) | `verificar.mjs --front --rapido --e2e e2e/quotations`, `e2e/requests` y `e2e/work-orders` (la semilla no rompe lo existente) | ✅ | 2026-12-21 |
| 2 | Lógica de la precarga, sin pantalla: ítem de la base → valores del formulario, bajas y textos de los avisos | `features/quotations/utils/itemBase.ts` (nuevo), `features/quotations/schemas/item.schema.ts` | `verificar.mjs --front --rapido` | ✅ | 2026-12-21 |
| 3 | La base en la carga del ítem: aviso "Usando como base…", "Quitar la base", avisos de importes, lote, moneda y bajas, confirmar bloqueado con bajas; se activa con `applyBase`, que llamará HU-16 | `features/quotations/components/useItemBase.ts` (nuevo), `components/ItemBaseNotice.tsx` (nuevo), `components/ItemForm.tsx`, `schemas/item.schema.ts` (campo `base`), `styles/styles.css` (ajuste aprobado; sin `ItemCostCard.tsx`) | `verificar.mjs --front --rapido --e2e e2e/quotations` (sin base nada cambia) | ✅ | 2026-12-21 |
| 4 | Tests E2E (los escribe el autor-e2e; se muestran y fallan en rojo porque no existe "Usar como base") | `frontend/e2e/quotations/item-base/item-base.e2e.spec.ts` | `verificar.mjs --front --rapido --e2e e2e/quotations/item-base` (rojo esperado) | ✅ | 12 tests, 12 en rojo |
| 5 | "Usar como base" en el historial y conexión con la precarga | `features/quotations/components/PartHistory.tsx`, `pages/ItemPage.tsx`, `components/ItemForm.tsx`, `components/useItemBase.ts` | `verificar.mjs --front --rapido --e2e e2e/quotations` (item-base en verde; part-history, items y assembly-components siguen en verde) | ✅ | item-base 12/12; quotations 192/206 (los 12 de consult, HU-15) |
| 6 | Verificación completa | — | `verificar.mjs --front --workers 1` (los 12 de `consult` de HU-15 van a fallar hasta que se actualice ese test: no se toca) | ✅ | 445/457: fallan solo los 12 de consult (HU-15) |
| 7 | Documentación descriptiva (`rules/docs.md`) | `features/quotations/README.md`, `docs/arquitectura/frontend-mocks.md`, `docs/testing/pruebas-frontend.md` | relectura contra el código | ✅ | |
| 8 | Revisión independiente | `revision-front.md` | veredicto del revisor-front | ✅ | requiere cambios (5a, 5b): corregidos en 8b |
| 9 | Cierre: `tests-front.md` y `progreso-front.md` finales, resumen | `.claude/plans/HU-17/**` | — | ✅ | |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho · ⏸ en espera.

## Decisiones del desarrollador

- 2026-12-21 — Bajas: como el prototipo, solo material y tercerizados; las de pintura y repuestos las rechaza la API en su campo.
- 2026-12-27 — No se toca HU-15: el E2E de `consult` lo actualiza quien hizo HU-15 (Yaco I Babiachuk).
- 2026-12-21 — HU-16 la hacen otros compañeros: se avanza con un plan parcial (pasos 1 a 3) que no depende del historial. Los E2E y la conexión quedan para cuando HU-16 esté en `develop`.

## Pendientes

- HU-15 (DTC-243, Yaco I Babiachuk): `e2e/quotations/consult/consult.e2e.spec.ts` compara el listado completo y sus filtros con códigos fijos y no incluye COT-117-2 a COT-117-5. Por decisión del desarrollador no se toca desde HU-17: lo actualiza quien hizo HU-15.
- Las dudas del analista-spec del front (2026-12-21) quedaron reemplazadas por las resoluciones del back en `escenarios.md`.
- Para el back / PO: dudas 1, 3, 4 y 8 (rol ERP en la base, respuesta del `POST` con material o proveedor dado de baja, base pedida por id directo).

## Bitácora

- 2026-12-21 — Cotejo con Jira: ok (2026-12-21). Título, historia y los 13 escenarios coinciden con la descripción de DTC-5 que pegó el desarrollador. El sprint no se pudo comprobar en Jira porque ningún conector de Atlassian llega al proyecto DTC; la HU dice sprint 4.
- 2026-12-21 — analista-spec escribió escenarios.md (29 escenarios) y devolvió 9 dudas. Se detectó la dependencia con HU-16.
- 2026-12-21 — Plan parcial (pasos 1 a 3) y tests-front.md preliminar, presentados para aprobación.
- 2026-12-21 — Paso 1, primera parte: `active` en el material y los proveedores (tipos y `breakdownOf` del mock, calculado con los catálogos). `verificar.mjs --front --rapido` en verde. Frenado antes de la semilla: usar P-450 o OXY-0001 cambia los conteos "N cotizaciones emitidas" que asserta items.e2e (HU-14.1). Se propone agregar piezas nuevas en `features/parts/api/parts.db.ts`.
- 2026-12-21 — Paso 1 hecho. Semilla: P-710 rev. A, rev. B, variante "Con chavetero", P-711 y P-712 (el plano P-620 propuesto chocaba con el test esc. 62 de HU-14.1, que crea P-620 como pieza nueva) y COT-117-2 a COT-117-5 vencidas. E2E: requests 49/49 y work-orders 31/31. quotations: los demás en verde; assembly-components 23/23 y commercial-conditions 24/24 solo con `--workers 1`, porque en paralelo se cortan por tiempo en tests distintos en cada corrida.
- 2026-12-21 — Paso 2 hecho: `valuesFromBase` y `valuesWithoutBase` en item.schema.ts; `describeBase`, `hasInactiveSelected` y `BASE_TEXTS` en utils/itemBase.ts. Lint y build en verde; la lógica no tiene E2E hasta HU-16. Duda abierta: bajas de proveedor en pintura y repuestos (el prototipo solo avisa material y tercerizados).
- 2026-12-21 — Paso 3 hecho: useItemBase (applyBase y removeBase, con useQuotation), ItemBaseNotice (aviso, moneda y bajas), en ItemForm la marca en el encabezado del paso y la confirmación bloqueada con bajas, el campo `base` en ItemFormValues y los estilos del prototipo. E2E de quotations 153/153 con `--workers 2`. Al retomar: conectar "Usar como base" de HU-16 a `applyBase`, tests E2E (autor-e2e), verificación completa, documentación, revisión y cierre.
- 2026-12-27 — Merge de develop (3c4b9ea). Conflictos: quotations.db.ts (COT-118-2 de HU-62 va antes de COT-117-2..5) y escenarios.md (se tomó la versión del back, 46 escenarios con dudas resueltas: hay que remapear tests-front.md). Verificación: requests 63/63; quotations 181/194: 12 fallan en e2e/quotations/consult (HU-15), que compara el listado completo y los filtros con códigos fijos y no incluye COT-117-2..5. HU-16 front ya está en develop, sin "Usar como base".
- 2026-12-27 — Plan de los pasos 4 a 9 aprobado. "Usar como base" solo en el alta de un ítem del primer nivel y en filas que no son componentes.
- 2026-12-27 — Paso 4 hecho: el autor-e2e escribió item-base.e2e.spec.ts (12 tests, @sprint4, fpaz). Se borró un helper sin usar (`useAsBaseButton`) que rompía el lint. Lint y build en verde; E2E 0/12: los 12 se abren en el historial de P-710 y fallan al buscar "Usar como base", que todavía no existe (rojo esperado).
- 2026-12-27 — Paso 5: código hecho (botón en PartHistory, pedido de base de ItemPage a ItemForm y useItemBase). Lint y build en verde. Los E2E no corrieron: el puerto 5180 lo ocupa Docker Desktop.
- 2026-12-27 — Paso 5 hecho. El test esperaba "8" y "2" en campos decimales y la pantalla muestra "8,00" y "2,00", el mismo formato que la edición de HU-14.1 (`money()` en nodeToValues): se alinearon tres valores del test. item-base 12/12 (2 workers); e2e/quotations 192/206: fallan solo los 12 de consult (HU-15), 2 inestables por tiempo pasaron al reintentarse.
- 2026-12-27 — Paso 6 hecho: `verificar.mjs --front --workers 1`. Lint y build en verde; E2E de todos los sprints 445/457 (53,7 min), sin inestables. Fallan solo los 12 de e2e/quotations/consult (HU-15, Yaco I Babiachuk), que no se tocan; por eso no queda marca.
- 2026-12-27 — Paso 7 hecho: README de quotations (sección CU-17, historial, tests y archivos), frontend-mocks.md (semilla de HU-17 y `active`) y pruebas-frontend.md (árbol, cobertura del Sprint 4 y el pendiente de consult).
- 2026-12-27 — Paso 8: revisor-front, "requiere cambios" (punto 5). 5a: la marca "Precargado de …" y el aviso de lote se ven desde el primer paso; en el prototipo, desde Material (`I.paso >= 3`). 5b: el prototipo marca el proveedor dado de baja en su campo al avanzar del paso; la pantalla frena recién al confirmar. Se espera la decisión del desarrollador.
- 2026-12-27 — Paso 8b (corrección de la revisión, aprobado por el desarrollador): 5a, la marca "Precargado de …" y el aviso de lote desde el paso Material; 5b, el proveedor dado de baja de la base es un error de su campo al avanzar de Material o Tercerizados (`inactiveSupplierErrors`, texto del prototipo); el material fuera del catálogo sigue frenando al confirmar. Test: el esc. 16/17 sigue el freno en el campo, el esc. 1 comprueba que la marca y el lote no salen en el primer paso y el esc. 3 comprueba la variante. README actualizado. item-base 12/12 (2 workers).
- 2026-12-27 — Paso 9, cierre. Después de 8b: item-base 12/12, items 41/41 y assembly-components 23/23. La verificación completa (paso 6) dio 445/457 por los 12 de consult (HU-15), pendiente de Yaco I Babiachuk. Sin commit ni push: lo decide el desarrollador.
