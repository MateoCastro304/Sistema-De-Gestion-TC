# Revisión del front — HU-14.3 Aplicar Condiciones Comerciales

Escrito por: revisor-front · 2026-12-06 (segunda vuelta)
Archivos revisados: `docs/arquitectura/frontend-estructura.md`, `docs/arquitectura/frontend-mocks.md`,
`docs/testing/pruebas-frontend.md`, `frontend/e2e/support/routes.ts`, `frontend/src/app/router/index.tsx`,
`features/quotations/README.md`, `api/quotations.api.ts`, `api/quotations.db.ts`, `api/quotations.mocks.ts`,
`api/quotations.queries.ts`, `components/CommercialConditions.tsx`, `components/DraftItems.tsx`,
`components/IssueModal.tsx`, `index.ts`, `pages/QuotationDraftPage.tsx`, `types/quotation.ts`,
`utils/errorMessages.ts`, `utils/format.ts`, `features/requests/api/requests.db.ts`, `styles/styles.css`;
nuevos: `e2e/quotations/commercial-conditions/commercial-conditions.e2e.spec.ts`, `components/ConditionsForm.tsx`,
`components/ConditionsPreview.tsx`, `components/ConfirmConditionsModal.tsx`, `components/ItemDiscountRow.tsx`,
`pages/CommercialConditionsPage.tsx`, `schemas/commercial-conditions.schema.ts`, `utils/pricing.ts`.

Segunda vuelta: la corrección del paso 8a (`progreso-front.md:33`) solo toca `docs/arquitectura/frontend-mocks.md`.
`git status --short` muestra el mismo conjunto de archivos que en la primera vuelta; los puntos 1 a 6 y 8 se
mantienen como estaban.

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Estructura: `index.ts` entre features, `app/providers`, imports `@/`, nombres, ruta/menú/panel | ✅ | `CommercialConditionsPage` se exporta por `quotations/index.ts:1` y el router lo importa de `@/features/quotations` (`app/router/index.tsx:31`); ruta `borrador/:id/condiciones` bajo `/cotizar` (`router/index.tsx:134`), sin menú, como el resto de `/cotizar` (`frontend-estructura.md` §rutas). De `app/` solo `app/providers` (`CommercialConditionsPage.tsx:5-7`, `IssueModal.tsx:3`). Nombres según §3: `schemas/commercial-conditions.schema.ts`, `utils/pricing.ts`, componentes en PascalCase. |
| 2 | `rules/frontend.md`: `shared/`, `http`, `ApiError`, `canAccess()`/`MODULE_ROLES`, estilos, accesibilidad, castellano | ✅ | `Input`, `Button`, `Modal`, `EmptyState` de `shared/` (`ConditionsForm.tsx:2`, `CommercialConditionsPage.tsx:9-10`); `http.put` (`quotations.api.ts:32`); errores con `isApiError`, `error.isNotFound` y `code` (`CommercialConditionsPage.tsx:44`, `errorMessages.ts:28`); los `400` van a su campo con `toFormField` + `setError` (`CommercialConditionsPage.tsx:117-123`); sin roles a mano (la guardia de `/cotizar` decide); estilos en `styles.css:1970-1987`; campos con `label`; textos en castellano. |
| 3 | Contrato: endpoints, campos, parámetros, errores tratados, nada fuera del alcance (§8) | ✅ | `PUT /quotations/{id}/commercial-conditions` con `paymentTerms`, `generalDiscount`, `itemDiscounts[{itemId,percentage,reason}]`, `downPaymentPercentage` (`types/quotation.ts:186-199`, contrato §3.14 4869-4887). Reemplazo completo (`commercial-conditions.schema.ts:119-129`, contrato 4893); sugerencia y ayudas (`ConditionsForm.tsx:19-24`, contrato 4900-4905); `PUT` recién al confirmar (`CommercialConditionsPage.tsx:98-129`, contrato 4906-4911); sin ítems, no disponible (`CommercialConditions.tsx:31-38`, contrato 4912-4913). 400 al campo, 404/409/422 como aviso (`errorMessages.ts:27-32`). Sin margen ni moneda por ítem. |
| 4 | Mocks: responden como el contrato, helpers de `shared/mocks/`, `authorize`, registrados, no exportados | ✅ | `quotations.mocks.ts:304-338`: `authorize(request, WRITE_ROLES)` con `MODULE_ROLES.quoting` (`:30`), `validationError` con los `field`/`message` del contrato (`:100-108`, contrato 4949-4956), `404 QUOTATION_NOT_FOUND`, `409 QUOTATION_NOT_DRAFT`, `422 QUOTATION_WITHOUT_ITEMS` (`:321-323`, contrato 4963-4965), responde la cotización completa recalculada. `quotationHandlers` ya registrado; `index.ts` no exporta mocks. |
| 5 | Prototipo: títulos, rótulos, botones, mensajes y avisos (salvo §8 o decisión registrada) | ✅ | Textos coinciden con `Prototipo.dc.html` (985-1011, 3045-3053, 3540, 3559, 3686-3687, 2850; "Ir a condiciones comerciales" por decisión en `progreso-front.md:44`). Observación no bloqueante de la primera vuelta: ubicación de los botones finales y la foto del encabezado difieren del prototipo; queda en la revisión manual con captura (`tests-front.md:97-100`). |
| 6 | Escenarios y tests: cada escenario en `tests-front.md`, ninguno borrado ni reescrito, `rules/frontend-tests.md`, ningún test debilitado | ✅ | Los 42 escenarios figuran en `tests-front.md:14-55`, con test, "ya cubierto" con cita o motivo. El spec tiene `[DTC-229][CU-14.3]` y `@sprint3`, 24 tests como el conteo, selectores por rol/rótulo/texto, URLs de `support/routes.ts:47-48`, sin importar `src/`. `e2e/quotations/quotations/` sin cambios (no aparece en `git status`). |
| 7 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | Corregido: en `docs/arquitectura/frontend-mocks.md:225-229` "Los archivos de la documentación vienen sin vista previa (`NO_PREVIEW`)." volvió al bullet "Semilla del prototipo", y el bullet de HU-14.3 (`:230-234`) quedó separado; el diff solo agrega líneas, sin alterar lo existente. README de la feature, `frontend-estructura.md` (estado y ruta) y `pruebas-frontend.md` (árbol y fila) describen lo hecho, sin bitácora. `git diff HEAD -- docs/` no toca `docs/dominio/`, `docs/decisiones/` ni `docs/api-contract/`. |
| 8 | Alcance: nada fuera de la HU ni del backend; sin dependencias ni configuración nuevas sin decisión | ✅ | Todos los archivos tocados están en la tabla de pasos de `progreso-front.md:25-33`; `DraftItems.tsx`/`format.ts` y el comentario de `QuotationDraftPage.tsx` tienen su aprobación registrada (`progreso-front.md:63,73`). Sin cambios en `backend/`, `package.json` ni configuración. |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

**Veredicto:** lista para cerrar

## Ajuste al prototipo 3.2

Escrito por: revisor-front · 2026-12-07 (segunda vuelta: se revisó de nuevo solo el punto 6)
Archivos revisados (`git diff HEAD`, todos modificados): `e2e/quotations/commercial-conditions/commercial-conditions.e2e.spec.ts`,
`features/quotations/README.md`, `components/ConditionsForm.tsx`, `components/ConditionsPreview.tsx`,
`components/ConfirmConditionsModal.tsx`, `components/DraftItems.tsx`, `components/ItemDiscountRow.tsx`,
`pages/CommercialConditionsPage.tsx`, `utils/pricing.ts`, `styles/styles.css`; plan: `progreso-front.md`
(sección "Ajuste al prototipo 3.2", l. 38-52) y `tests-front.md`. Prototipo:
`docs/prototipo/Castro Torneria - Prototipo (un solo archivo) 3.2.html` (búsquedas puntuales).

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Estructura: `index.ts` entre features, `app/providers`, imports `@/`, nombres, ruta/menú/panel | ✅ | Imports nuevos con `@/` (`ConditionsPreview.tsx:1` `@/shared/lib/cn`) o de la misma feature (`DraftItems.tsx:3` `../utils/format`). Sin archivos, rutas ni entradas de menú nuevas. |
| 2 | `rules/frontend.md`: `shared/`, `http`, `ApiError`, `canAccess()`/`MODULE_ROLES`, estilos, accesibilidad, castellano | ✅ | Clases elegidas con `cn()` (`ConditionsPreview.tsx`, `conditions-summary__item-discount--on`); estilos nuevos en `styles.css` (`.quotation-item__discount`, `.conditions-item*`, `.conditions-summary__*`, `.issue-summary--boxed`), sin estilos en línea. Los botones siguen siendo `Button` de `shared/` y ahora se pasan por la prop `actions` (`CommercialConditionsPage.tsx:155-168`, `ConditionsForm.tsx:133`). Comentarios y textos en castellano. |
| 3 | Contrato: endpoints, campos, parámetros, errores tratados, nada fuera del alcance (§8) | ✅ | Sin cambios en llamadas ni errores. `pricing.ts:82-83` suma el descuento general (`cost − afterGeneral`) y el de ítem (`afterGeneral − net`) con las mismas fórmulas y redondeo que ya usaba (contrato §3.13); `discountTotal` no cambió. La etiqueta del borrador lee `item.discount.percentage`, que ya devolvía la API (`DraftItems.tsx:41-43`). |
| 4 | Mocks: responden como el contrato, helpers de `shared/mocks/`, `authorize`, registrados, no exportados | ➖ | El ajuste no tocó mocks. |
| 5 | Prototipo: títulos, rótulos, botones, mensajes y avisos (salvo §8 o decisión registrada) | ✅ | Coinciden con la 3.2: "Subtotal sin descuentos", "Total de descuentos", "Descuento general · N %" / "Descuento general" y "Sin descuento" (`dgLbl`/`dg`), "Descuentos por ítem" con "Sin descuentos" (`di`), "Descuento N % · − $ …" / "Sin descuento propio" (`diTxt`), "N u. × precio", "Seña · N %" / "Seña" / "Sin seña" y "A cobrar por adelantado" (`cc.res`), "Ítems"; en el formulario "Ítem N · descripción" y "pieza · N u. · costo total …" (`ItemDiscountRow.tsx:42-47`); en la tabla "Desc. − N %" (`diTxt` del borrador). Los montos del resumen usan la misma cuenta que el prototipo (`K.items.reduce(… x.k.total - x.con.trasG …)` y `… x.con.trasG - x.con.neto …`). El ícono de la ventana de confirmación queda afuera por decisión (`progreso-front.md:40`). |
| 6 | Escenarios y tests: cada escenario en `tests-front.md`, ninguno borrado ni reescrito, `rules/frontend-tests.md`, ningún test debilitado | ✅ | Tests: los cambios del spec reemplazan las aserciones del resumen viejo ("Ítem 1 · … c/u") por las filas de la 3.2 con `exact: true`, y agregan las de "Desc. − N %" (esc. 18); no se borró ni se aflojó ninguna aserción de comportamiento, y el conteo de "$ 99.999,99" a 3 está justificado con el contrato en el propio test. Siguen 24 tests, misma etiqueta y describe. Plan: corregida la copia truncada; `tests-front.md:102-108` tiene la sección "Ajuste al prototipo 3.2 (2026-12-07)" una sola vez y completa, y `git diff HEAD -- tests-front.md` solo agrega esas líneas, sin tocar la tabla de escenarios (`:14-55`). |
| 7 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | README de la feature (`features/quotations/README.md:42-45`) describe el resumen de la 3.2, el recuadro por ítem y "Desc. − N %", sin bitácora. `frontend-estructura.md`, `frontend-shared.md`, `frontend-mocks.md` y `pruebas-frontend.md` no describen estos detalles (sin rutas, componentes de `shared/`, mocks ni tests nuevos). `git diff HEAD -- docs/` vacío. |
| 8 | Alcance: nada fuera de la HU ni del backend; sin dependencias ni configuración nuevas sin decisión | ✅ | Los diez archivos son los de los pasos A1-A6 (`progreso-front.md:46-51`). Trabajo sobre `develop` a pedido explícito del desarrollador (`progreso-front.md:42`). Sin cambios en `backend/`, `package.json` ni configuración. |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

**Veredicto:** lista para cerrar
