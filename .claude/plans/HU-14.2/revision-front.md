# Revisión del front — HU-14.2 Registrar componentes de conjunto

Escrito por: revisor-front · 2026-12-17
Archivos revisados: `frontend/src/features/quotations/api/quotations.db.ts`, `api/quotations.mocks.ts`,
`types/quotation.ts`, `schemas/item.schema.ts`, `utils/itemCosts.ts`, `utils/itemText.ts`, `utils/errorMessages.ts`,
`components/ItemForm.tsx` (nuevo), `ItemComponentsStep.tsx` (nuevo), `ItemComponentFrame.tsx` (nuevo),
`DeleteComponentModal.tsx` (nuevo), `ItemTypeAndFiles.tsx`, `ItemGeneralFields.tsx`, `ItemSteps.tsx`, `ItemCostCard.tsx`,
`ItemCostsStep.tsx`, `ItemDrawing.tsx`, `DraftItems.tsx`, `pages/ItemPage.tsx`, `features/quotations/README.md`;
`frontend/src/features/parts/api/parts.db.ts`, `frontend/src/features/requests/api/requests.db.ts`,
`frontend/src/styles/styles.css`; `frontend/e2e/quotations/assembly-components/assembly-components.e2e.spec.ts` (nuevo);
`docs/arquitectura/frontend-mocks.md`, `docs/testing/pruebas-frontend.md`, `docs/seguimiento/inconsistencias-documentales.md`.

## Primera vuelta

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Estructura: `index.ts` entre features, `app/providers`, imports `@/`, nombres, ruta/menú/panel | ✅ | A otra feature solo por su `index.ts` (`ItemForm.tsx` importa `@/features/requests`); de `app/` solo `app/providers`; los mocks importan solo `*.db.ts` y `types/` de otras features. Nombres según `frontend-estructura.md` §3. Sin ruta, menú ni panel nuevos |
| 2 | `rules/frontend.md`: `shared/`, `http`, `ApiError`, `canAccess()`/`MODULE_ROLES`, estilos, accesibilidad, castellano | ✅ | `Table` (`rowClassName` ya existía), `TrashButton`, `Modal`, `Button`, `EmptyState` de `shared/`; los botones nativos siguen el patrón ya usado en la feature (`DraftItems.tsx:75`, `ItemOwnProcessesStep.tsx:60`). Errores por `code` y `details`; sin `axios` ni roles a mano; estilos en `styles.css`; `aria-label` en los botones de ícono; castellano |
| 3 | Contrato: endpoints, campos, parámetros, errores tratados, nada fuera del alcance (§8) | ✅ | Alta con el árbol (D-106); `PATCH` con la lista completa por nivel y `{ id }` sin cambios (D-107/D-124); `material: null` solo en conjunto/reparación (L5723, L8120); `QuotationComponent` según L5496-5508; `ASSEMBLY_WITHOUT_COMPONENTS` e `ITEM_WITHOUT_COST` como aviso; aviso de lote del cliente (L5616-5617) |
| 4 | Mocks: responden como el contrato, helpers de `shared/mocks/`, `authorize`, registrados, no exportados | ✅ | `apiError`, `validationError`, `authorize(request, WRITE_ROLES)`, `readPathId` (`quotations.mocks.ts:1031-1140`); mensajes del contrato (L5925-5948) y de DOC-53; costo recursivo (`quotations.db.ts` `costNode`, L5586-5593); componentes sin precio |
| 5 | Prototipo: títulos, rótulos, botones, mensajes y avisos (salvo §8 o decisión registrada) | ❌ | `ItemForm.tsx` (aviso de la barra del ítem dentro de un componente) decía siempre «…del conjunto.»; el prototipo V4.0 dice «del trabajo de reparación» si la raíz es una reparación |
| 6 | Escenarios y tests: cada escenario en `tests-front.md`, ninguno borrado ni reescrito, `rules/frontend-tests.md`, ningún test debilitado | ✅ | Los 70 escenarios ubicados (26 con test, 13 ya cubiertos, 31 sin test con motivo); 23 tests con `[DTC-230][CU-14.2]` y `@sprint4`, selectores accesibles, sin importar `src/`; los 3 ajustes del paso 6 justificados en la bitácora |
| 7 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | README, `frontend-mocks.md` y `pruebas-frontend.md` al día, sin bitácora; normativa sin cambios; DOC-53 en `docs/seguimiento/` |
| 8 | Alcance: nada fuera de la HU ni del backend; sin dependencias ni configuración nuevas sin decisión | ✅ | Solo archivos del plan y DOC-53 (decisión registrada); sin `backend/`, `package.json` ni configuración |

Observaciones menores de la primera vuelta: ruta interna de los errores de un componente calculada por veracidad
(`errorMessages.ts`), `aria-label` de `ItemCostCard` fijo en «Costo del ítem», comillas invertidas escapadas en
comentarios de `ItemForm.tsx`.

## Segunda vuelta (corrección del paso 9b)

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 5 | Prototipo | ✅ | `ItemForm.tsx:603-608`: «…para volver a los otros pasos del ${component.root.type === "REPAIR" ? "trabajo de reparación" : "conjunto"}.», igual que el prototipo (`raiz.f.tipo === 'Reparación' ? 'trabajo de reparación' : 'conjunto'`) |
| obs. | Ruta del error de un componente | ✅ | `errorMessages.ts` (`itemFieldErrors`): `STEP_OF_FIELD[...] !== undefined`; el comentario de `ItemFieldError.component` dice ahora que se muestra en «Componentes» con su nombre (opción A del desarrollador), coherente con `ItemForm` (`report`) |
| obs. | `aria-label` de la tarjeta de costo | ✅ | `ItemCostCard.tsx`: `aria-label={component ? 'Costo del componente' : 'Costo del ítem'}`, igual que el título |
| obs. | Comentarios | ✅ | `ItemForm.tsx:54`: sin barras invertidas |
| 2 | `rules/frontend.md` (no se mezclan patrones) | ❌ | `ItemForm.tsx` se pasó por prettier con su configuración por omisión (el front no tiene `.prettierrc`): ahora todo el archivo usa comillas dobles y punto y coma (`ItemForm.tsx:1-12`, `:606-607`), mientras el resto de la feature y del front usa comillas simples sin punto y coma (`ItemPage.tsx:1-8`, `ItemComponentsStep.tsx:1-7`, `errorMessages.ts`). Incumple «No se mezclan patrones» (`.claude/rules/frontend.md`, Alcance). Se resuelve volviendo el archivo al estilo del resto (comillas simples, sin `;`, el ancho de línea que tenía), sin otros cambios |

No vi que las correcciones rompan nada alrededor: `component.root.type` ya llegaba por `ComponentContext`; el cambio de
`errorMessages.ts` solo toca el `path` interno de los errores de un componente, que `ItemForm` no usa para marcar campos.

**Veredicto:** requiere cambios: 1 punto (2)
