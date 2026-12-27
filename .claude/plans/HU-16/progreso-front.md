# Progreso del front — HU-16 Consultar historial de cotizaciones de una pieza

Estado: cerrada
Plan aprobado: sí (2026-12-26)
Rama: feature/DTC-263-consult-part-quotation-history-frontend
HU: `docs/dominio/historias-de-usuario/sprint4/hu-16-consultar-historial-de-cotizaciones-de-una-pieza.md` (Jira: DTC-4; subtarea de frontend: DTC-263)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`
Feature: `frontend/src/features/parts/` (API y mock del historial) y `frontend/src/features/quotations/` (la pantalla) · E2E: `frontend/e2e/quotations/part-history/` · `@sprint4`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests E2E (frontend/e2e/) quedan reservados al autor-e2e (hook guardia, G13).
  - escenarios.md es el mismo que usa la HU de backend: si ya existe, se reutiliza.
-->

## Pasos

Mocks → tests → pantalla. Se quitan los pasos que no aplican; nunca se juntan dos en uno.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Tipos del historial y mock de `GET /factories/{factoryId}/parts/history` (solo `EC`; `400`, `403`, `404`; solo cotizaciones emitidas; ítems de primer nivel y componentes; `workOrderId`; `costDeviation` siempre `null`); ajustar la semilla solo si falta algo | `features/parts/types/part.ts`, `parts/api/parts.mocks.ts`, `quotations/api/quotations.db.ts` si hace falta (el registro en `app/mocks/handlers.ts` ya existe) | `verificar.mjs --front --rapido` | ✅ | 2026-12-26 |
| 2 | Tests E2E (los escribe el autor-e2e; se muestran y fallan en rojo por la razón correcta) | `frontend/e2e/quotations/part-history/part-history.e2e.spec.ts` (`e2e/support/routes.ts` no cambia) | `verificar.mjs --front --rapido --e2e e2e/quotations/part-history` (rojo esperado) | ✅ | 2026-12-26 |
| 3 | API: `getPartHistory`, clave y hook `usePartHistory`, exportados por el `index.ts` de `parts` | `features/parts/api/parts.api.ts`, `parts.keys.ts`, `parts.queries.ts`, `parts/index.ts` | `verificar.mjs --front --rapido` | ✅ | 2026-12-26 |
| 4 | Componentes: `PartHistory` (grupos, tabla, avisos), botón "Consultar historial" y línea "Historial: …" en el paso "Pieza" | `features/quotations/components/PartHistory.tsx`, `ItemPartField.tsx`, `ItemForm.tsx`, `utils/**` | `verificar.mjs --front --rapido` | ✅ | 2026-12-26 |
| 5 | Pantalla y conexión: el historial dentro de `ItemPage` (la carga queda montada y oculta, así no se pierde lo ingresado), "Ver" al detalle y "Volver" al historial | `features/quotations/pages/ItemPage.tsx`, `pages/QuotationDetailPage.tsx`, `utils/paths.ts`, `styles/styles.css` | `verificar.mjs --front --rapido --e2e e2e/quotations/part-history` (verde) | ✅ | 2026-12-26 |
| 6 | Verificación completa | — | `verificar.mjs --front` | ✅ | 2026-12-26 |
| 7 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/frontend-estructura.md`, `frontend-mocks.md`, `docs/testing/pruebas-frontend.md`, README de `parts` y de `quotations` | relectura contra el código | ✅ | 2026-12-26 |
| 8 | Revisión independiente | `revision-front.md` | veredicto del revisor-front | ✅ vuelta 2: lista para cerrar | |
| 9 | Cierre: `tests-front.md` y `progreso-front.md` finales, resumen | `.claude/plans/HU-16/**` | — | ✅ | 2026-12-26 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-26 — "apruebo" el plan con tres decisiones: (1) «Hoja de ruta»: "es necesario aclararlo de alguna manera": el botón se muestra solo en la cotización con `workOrderId` y, al tocarlo, avisa que la hoja de ruta se incorpora más adelante (D-104); (2) "confirmo": «Usar como base» es de CU-17 (HU-17, DTC-5) y no se programa en esta HU; (3) "sí": «Ver» sale de la carga del ítem hacia el detalle y se pierde lo ingresado, pero la consulta del historial se conserva.

## Pendientes

- (ninguno)

## Bitácora

- 2026-12-26 — Cotejo con Jira: ok. DTC-4 (padre de DTC-263) y la HU de `docs/` coinciden en título, historia, sprint 4 y los 15 escenarios.
- 2026-12-26 — `escenarios.md` traído a esta rama desde `origin/feature/consult-part-quotation-history-backend` (lo escribió el analista para el backend; 52 escenarios). Antes: `escenarios.md` no estaba en esta rama: lo escribió el analista para la HU de backend y vive en `origin/feature/consult-part-quotation-history-backend` (sin mergear a `develop`). Se espera la decisión del desarrollador.
- 2026-12-26 — Plan armado; falta aprobación.
- 2026-12-26 — Plan aprobado. Paso 1 en curso.
- 2026-12-26 · Paso 1 hecho: tipos del historial (`parts/types/part.ts`), `issuedAppearancesOf` en `quotations.db.ts` y el handler `GET /api/factories/:factoryId/parts/history` en `parts.mocks.ts`. La semilla alcanza sin cambios: P-450 A (COT-119-1 Adjudicado, con OT), P-450 B (COT-117-1 Vencido, COT-120-1 Cotizado) y su variante roscada sin cotizaciones, OXY-0001 (COT-118-1 Adjudicado parcial), P-4501 y OXY-0002 solo en borradores. Lint y build en verde.
- 2026-12-26 · Paso 2 hecho: 13 E2E (autor-e2e) en `e2e/quotations/part-history/`; los 13 fallan en rojo en `consult(page).click()`, porque el botón "Consultar historial" todavía no existe. Lint y build en verde. El autor dejó supuestos de pantalla a confirmar en los pasos 4 y 5 (formato de fechas y dólar, título de cada tarjeta, "N cotizaciones", etiquetas de estado, "Volver" del detalle).
- 2026-12-26 · Paso 3 hecho: `getPartHistory`, `partKeys.history`, `usePartHistory` (con `enabled` y sin pedir con el plano vacío) y exports en `parts/index.ts`. Lint y build en verde.
- 2026-12-26 · Paso 4 hecho: `PartHistory.tsx` (pantalla del historial), `utils/partHistory.ts` (consulta, cuenta y línea "Historial: …"), `PartHistoryEntry` dentro de `ItemPartField.tsx` (botón y línea) y `onOpenHistory` en `ItemForm.tsx` (opcional: el cableado con `ItemPage` es del paso 5). Lint y build en verde. Los estilos de `.history-*` y `.item-history*` van en el paso 5 (`styles.css`). Pendiente de revisar contra el E2E en el paso 5: el título de la tarjeta sigue el prototipo (`pzLabel` + variante, p. ej. "P-450 rev. B · variante · …") y el test supone `P-450 · …`.
- 2026-12-26 · Paso 5 hecho: `ItemPage.tsx` (el historial es una entrada de URL `?historial=<consulta>`; la carga queda montada y oculta mientras se ve el historial), `PartHistory.tsx` (encabezado con el enlace "Volver a la carga del ítem", tarjetas también sin cotizaciones, "Ver" lleva al detalle), `ItemPartField.tsx` y `styles.css`. `QuotationDetailPage.tsx` y `paths.ts` no se tocaron: el "Volver" del detalle ya hace `navigate(-1)` y regresa al historial. Se corrigieron 5 tests E2E por contradecir contrato o prototipo (título de tarjeta `pzLabel`, el contrato no trae el nombre del ítem, enlace y no botón en el encabezado, conteos por rol/visibles, subtítulo "<pieza> · N cotizaciones"). 13/13 en verde, lint y build en verde.
- 2026-12-26 · Paso 7 hecho (aprobado con la verificación completa del paso 6 todavía corriendo): documentación descriptiva en `frontend-estructura.md`, `frontend-mocks.md`, `pruebas-frontend.md` y los README de `parts` y `quotations`.
- 2026-12-26 · Paso 6 hecho: `verificar.mjs --front` lint ✅, build ✅, E2E 445/445 ✅. Los README de `parts` y `quotations` (paso 7) cambiaron durante la corrida, por eso no dejó marca; se repitió la rápida de la feature (13/13).
- 2026-12-26 · Paso 8 (vuelta 1): revisor-front "requiere cambios", 1 punto (2): `PartHistory.tsx:85` escribe el guion a mano en vez de `<ValueOrDash>`. Se propone el paso 8b.
- 2026-12-26 · Paso 8b hecho (celda de observaciones con `<ValueOrDash>`; rápida 13/13). Paso 8 vuelta 2: revisor-front "lista para cerrar".
- 2026-12-26 · Paso 9 hecho: cierre. `tests-front.md` con estado y conteo reales. HU-16 (frontend) cerrada; sin commit ni push.
