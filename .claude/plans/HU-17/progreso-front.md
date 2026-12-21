# Progreso del front — HU-17 Registrar Ítem a partir de Cotización Anterior

Estado: esperando-usuario: plan parcial terminado; se retoma cuando HU-16 (DTC-4) esté en develop
Plan aprobado: sí (2026-12-21)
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

Plan **parcial**: HU-16 (DTC-4, historial de la pieza) la hacen otros compañeros y es la única entrada a la
precarga. Se avanza con lo que no depende del historial; el resto se planifica al retomar.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Mocks al día con el contrato: `active` en el material y los proveedores de `GET /quotations/:id` (D-105) y cotizaciones emitidas que sirvan de base | `features/quotations/types/quotation.ts`, `features/quotations/api/quotations.db.ts`, `features/parts/api/parts.db.ts` (ajuste aprobado: P-710 y sus componentes) | `verificar.mjs --front --rapido --e2e e2e/quotations`, `e2e/requests` y `e2e/work-orders` (la semilla no rompe lo existente) | ✅ | 2026-12-21 |
| 2 | Lógica de la precarga, sin pantalla: ítem de la base → valores del formulario, bajas y textos de los avisos | `features/quotations/utils/itemBase.ts` (nuevo), `features/quotations/schemas/item.schema.ts` | `verificar.mjs --front --rapido` | ✅ | 2026-12-21 |
| 3 | La base en la carga del ítem: aviso "Usando como base…", "Quitar la base", avisos de importes, lote, moneda y bajas, confirmar bloqueado con bajas; se activa con `applyBase`, que llamará HU-16 | `features/quotations/components/useItemBase.ts` (nuevo), `components/ItemBaseNotice.tsx` (nuevo), `components/ItemForm.tsx`, `schemas/item.schema.ts` (campo `base`), `styles/styles.css` (ajuste aprobado; sin `ItemCostCard.tsx`) | `verificar.mjs --front --rapido --e2e e2e/quotations` (sin base nada cambia) | ✅ | 2026-12-21 |
| — | **En espera de HU-16**: tests E2E, conexión con "Usar como base", verificación completa, documentación, revisión y cierre | se planifican al retomar | — | ⏸ | |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho · ⏸ en espera.

## Decisiones del desarrollador

- 2026-12-21 — Bajas: como el prototipo, solo material y tercerizados; las de pintura y repuestos las rechaza la API en su campo.
- 2026-12-21 — HU-16 la hacen otros compañeros: se avanza con un plan parcial (pasos 1 a 3) que no depende del historial. Los E2E y la conexión quedan para cuando HU-16 esté en `develop`.

## Pendientes

- Dependencia: "Usar como base" vive en el historial de la pieza (HU-16, DTC-4). Acordar con quienes la hacen la interfaz `applyBase(quotationId, itemId)`.
- Las 9 dudas del analista-spec: la resolución propuesta está en el plan parcial (2026-12-21) y se confirma con su aprobación.
- Para el back / PO: dudas 1, 3, 4 y 8 (rol ERP en la base, respuesta del `POST` con material o proveedor dado de baja, base pedida por id directo).

## Bitácora

- 2026-12-21 — Cotejo con Jira: ok (2026-12-21). Título, historia y los 13 escenarios coinciden con la descripción de DTC-5 que pegó el desarrollador. El sprint no se pudo comprobar en Jira porque ningún conector de Atlassian llega al proyecto DTC; la HU dice sprint 4.
- 2026-12-21 — analista-spec escribió escenarios.md (29 escenarios) y devolvió 9 dudas. Se detectó la dependencia con HU-16.
- 2026-12-21 — Plan parcial (pasos 1 a 3) y tests-front.md preliminar, presentados para aprobación.
- 2026-12-21 — Paso 1, primera parte: `active` en el material y los proveedores (tipos y `breakdownOf` del mock, calculado con los catálogos). `verificar.mjs --front --rapido` en verde. Frenado antes de la semilla: usar P-450 o OXY-0001 cambia los conteos "N cotizaciones emitidas" que asserta items.e2e (HU-14.1). Se propone agregar piezas nuevas en `features/parts/api/parts.db.ts`.
- 2026-12-21 — Paso 1 hecho. Semilla: P-710 rev. A, rev. B, variante "Con chavetero", P-711 y P-712 (el plano P-620 propuesto chocaba con el test esc. 62 de HU-14.1, que crea P-620 como pieza nueva) y COT-117-2 a COT-117-5 vencidas. E2E: requests 49/49 y work-orders 31/31. quotations: los demás en verde; assembly-components 23/23 y commercial-conditions 24/24 solo con `--workers 1`, porque en paralelo se cortan por tiempo en tests distintos en cada corrida.
- 2026-12-21 — Paso 2 hecho: `valuesFromBase` y `valuesWithoutBase` en item.schema.ts; `describeBase`, `hasInactiveSelected` y `BASE_TEXTS` en utils/itemBase.ts. Lint y build en verde; la lógica no tiene E2E hasta HU-16. Duda abierta: bajas de proveedor en pintura y repuestos (el prototipo solo avisa material y tercerizados).
- 2026-12-21 — Paso 3 hecho: useItemBase (applyBase y removeBase, con useQuotation), ItemBaseNotice (aviso, moneda y bajas), en ItemForm la marca en el encabezado del paso y la confirmación bloqueada con bajas, el campo `base` en ItemFormValues y los estilos del prototipo. E2E de quotations 153/153 con `--workers 2`. Al retomar: conectar "Usar como base" de HU-16 a `applyBase`, tests E2E (autor-e2e), verificación completa, documentación, revisión y cierre.
