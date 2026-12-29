# Progreso del front — HU-14.2 Registrar Componentes de Conjunto

Estado: cerrada
Plan aprobado: sí (2026-12-17)
Rama: feature/DTC-230-register-assembly-components-frontend
HU: `docs/dominio/historias-de-usuario/sprint4/hu-14.2-registrar-componentes-de-conjunto.md` (Jira: DTC-230)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`
Feature: `frontend/src/features/quotations/` · E2E: `frontend/e2e/quotations/assembly-components/` · `@sprint4`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests E2E (frontend/e2e/) quedan reservados al autor-e2e (hook guardia, G13).
  - escenarios.md es el mismo que usa la HU de backend: si ya existe, se reutiliza.
-->

## Pasos

Mocks → tests → pantalla. Rutas relativas a `frontend/src/features/quotations/` salvo indicación.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Mocks al día con el contrato: componentes recursivos con sus partidas y costos (`ownCost`, `componentsCost`), `REPAIR`, material opcional; `POST`/`PATCH`/`DELETE` con componentes y las decisiones DOC-53; semilla (borrador con el reductor del esc. 5, un conjunto con un subconjunto, pieza P-210) sin romper la de HU-23 | `api/quotations.db.ts`, `api/quotations.mocks.ts`, `types/quotation.ts`, `features/parts/api/parts.db.ts`, `features/requests/api/requests.db.ts` (solicitud COT-107 con el borrador COT-107-1) | `verificar.mjs --front --rapido --e2e e2e/quotations` y `e2e/requests` (siguen verdes) | ✅ |  2026-12-17 |
| 2 | Tests E2E (autor-e2e; rojos por la razón correcta) | `frontend/e2e/quotations/assembly-components/**` | `verificar.mjs --front --rapido --e2e e2e/quotations/assembly-components` (rojo esperado) | ✅ |  2026-12-17 |
| 3 | API: lo que falte de `api/` y los mensajes de error (`ASSEMBLY_WITHOUT_COMPONENTS`, rutas `components[i]…`) | `utils/errorMessages.ts` (y `api/` si hace falta) | `verificar.mjs --front --rapido` | ✅ |  2026-12-17 |
| 4 | Formulario y cálculo: tipo de ítem, cantidad por conjunto, lista recursiva de componentes, validación de cada paso, orden de pasos con "Componentes", cuerpos del alta y del `PATCH` (D-124), costo recursivo | `schemas/item.schema.ts`, `utils/itemCosts.ts`, `utils/itemText.ts` | `verificar.mjs --front --rapido` | ✅ |  2026-12-17 |
| 5 | Componentes: selector de tipo, campos del componente, paso "Componentes" (tabla, vacío, avisos), recuadro del componente con su barra de pasos, eliminar componente, costo del ítem y resumen con "Componentes"; estilos del prototipo | `components/ItemTypeAndFiles.tsx`, `ItemGeneralFields.tsx`, `ItemSteps.tsx`, `ItemCostCard.tsx`, `ItemCostsStep.tsx`, nuevos `ItemComponentsStep.tsx`, `ItemComponentFrame.tsx`, `DeleteComponentModal.tsx`; `frontend/src/styles/styles.css` | `verificar.mjs --front --rapido` | ✅ |  2026-12-17 |
| 6 | Pantalla: `ItemPage` con la pila de cargas (ítem → componente → subcomponente), confirmar/cancelar de cada nivel, avisos; el borrador muestra "Conjunto · N componentes" | `pages/ItemPage.tsx` (+ `components/ItemForm.tsx`, `schemas/item.schema.ts` [chosenPart], `components/ItemDrawing.tsx` [título]) (y un `components/ItemForm.tsx` si el cuerpo se separa), `components/DraftItems.tsx` | `verificar.mjs --front --rapido --e2e e2e/quotations` (verde) | ✅ |  2026-12-17 |
| 7 | Verificación completa | — | `verificar.mjs --front` | ✅ |  2026-12-17 |
| 8 | Documentación descriptiva | `features/quotations/README.md`, `docs/arquitectura/frontend-mocks.md`, `docs/testing/pruebas-frontend.md` | relectura contra el código | ✅ |  2026-12-17 |
| 9 | Revisión independiente | `revision-front.md` | veredicto del revisor-front | ✅ |  2026-12-17 |
| 10 | Cierre | `.claude/plans/HU-14.2/**` | — | ✅ | 2026-12-17 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-17 — Dudas de especificación (8, registradas como DOC-53 en `docs/seguimiento/inconsistencias-documentales.md`): "banco las propuestas". Los mocks siguen: (a) orden 400 → 404 → 409 de pieza → 422 sin componentes → 422 sin costo; (b) `components` ausente o vacía en un conjunto/reparación → 422 `ASSEMBLY_WITHOUT_COMPONENTS`; (c) «La cantidad por conjunto puede ser de hasta 1.000.000»; (d) descuento sobre un componente → 400 «El ítem no es de esta cotización.»; (e) `DELETE` de un componente → 404 `QUOTATION_ITEM_NOT_FOUND`; (f) `deliveryDays` en un componente con el mensaje de `quantity`, y `type`/`part` en el PATCH de un componente con «El tipo de ítem y la pieza no se modifican»; (g) el aviso de costos de lote lo muestra la pantalla, con el texto del prototipo; (h) sin `details` en `QUOTATION_NOT_DRAFT`, `ASSEMBLY_WITHOUT_COMPONENTS` e `ITEM_WITHOUT_COST`.

- 2026-12-17 — Confirmación de eliminar un componente con un solo subcomponente: "También se elimina su subcomponente y se recalculan los totales." (concordancia corregida respecto del prototipo; con 2 o más, el texto del prototipo). "si, dale".

## Pendientes

- (ninguno)

## Bitácora

- 2026-12-17 — Arranque: HU, contrato (sprint 4) y prototipo (V4.0) resueltos. En `develop`: se espera que el desarrollador cree la rama de la HU.
- 2026-12-17 — Rama creada por el desarrollador. Cotejo con Jira: ok (2026-12-17) — título, historia, sprint 4 y los 16 escenarios coinciden.
- 2026-12-17 — analista-spec: escenarios.md con 70 escenarios y 8 dudas; se presentan al desarrollador.
- 2026-12-17 — Plan aprobado ("dale"). Empieza el paso 1.
- 2026-12-17 — Ajuste del plan aprobado ("dale"): `types/quotation.ts` pasa al paso 1 (los mocks no compilan sin él) y se suma `requests.db.ts` con la solicitud COT-107 y su borrador COT-107-1 para los conjuntos de la semilla.
- 2026-12-17 — Paso 1 hecho: tipos, db (árbol de componentes, costos recursivos, COT-107-1), mocks de ítems con componentes y DOC-53, piezas y solicitud COT-107. E2E quotations 130/130, requests 16/16, files 12/12.
- 2026-12-17 — Paso 1 aprobado ("dale"). Empieza el paso 2 (autor-e2e).
- 2026-12-17 — Paso 2 hecho: autor-e2e escribió 23 tests; 22 en rojo porque falta la pantalla; el del esc. 64 se corrigió (aviso "Ítem y pieza eliminados.") y ya pasa. Duda abierta: texto de la confirmación con 1 subcomponente.
- 2026-12-17 — Paso 2 aprobado. Esc. 19 devuelto al autor-e2e con el texto decidido. Empieza el paso 3.
- 2026-12-17 — Paso 3 hecho: errorMessages con errores de componentes (ubicación en el árbol + ruta interna, paso "Componentes" = 7) y ASSEMBLY_WITHOUT_COMPONENTS. E2E items 41/41.
- 2026-12-17 — Paso 3 aprobado. Empieza el paso 4.
- 2026-12-17 — Paso 4 hecho: formulario recursivo (type, quantityPerAssembly, components con la misma forma), orden de pasos con Componentes (7), validación del componente y del paso Componentes, material opcional en conjuntos, alta con el árbol y PATCH por nivel (D-124), costo recursivo, textos. E2E items 41/41.
- 2026-12-17 — Paso 4 aprobado. Empieza el paso 5.
- 2026-12-17 — Paso 5 hecho: selector de tipo (botones), campos del componente, barra de pasos por orden del tipo (y la del componente), tarjeta y resumen con Componentes, nuevos ItemComponentsStep, ItemComponentFrame, DeleteComponentModal; estilos item-comp del prototipo y filas sub/total. Props con valores por omisión hasta que ItemPage los pase (paso 6). E2E items 41/41.
- 2026-12-17 — Paso 5 aprobado. Empieza el paso 6.
- 2026-12-17 — Ajuste del paso 6 aprobado ("dale"): chosenPart en el formulario (solo para mostrar la pieza) y título opcional de ItemDrawing ("Plano del componente").
- 2026-12-17 — Paso 6 hecho: ItemForm (un nivel: ítem o componente) + ItemPage con la pila de niveles; DraftItems con "Conjunto · N componentes". 3 tests corregidos por el autor-e2e (selectores "Porcentaje" exacto y opción de pieza P-210; esc. 31 sin el costo propio que el prototipo no muestra). E2E quotations 153/153, requests verdes. Capturas revisadas.
- 2026-12-17 — Paso 6 aprobado. Empieza el paso 7.
- 2026-12-17 — Paso 7 hecho: verificar --front completo en verde (lint, build, E2E 315/315).
- 2026-12-17 — Paso 7 aprobado. Empieza el paso 8.
- 2026-12-17 — Paso 8 hecho: README de cotizaciones (sección Componentes de conjunto, tests, archivos), frontend-mocks.md (conjuntos, DOC-53, semilla COT-107-1), pruebas-frontend.md (árbol y fila del E2E nuevo).
- 2026-12-17 — Paso 8 aprobado. Empieza el paso 9 (revisor-front).
- 2026-12-17 — Paso 9 hecho: revisor-front "requiere cambios" por 1 punto (aviso de la barra dentro de un componente: "conjunto" o "trabajo de reparación" según la raíz, prototipo V4.0) + 3 observaciones menores. Se proponen correcciones antes del cierre.
- 2026-12-17 — Paso 9b hecho (aprobado con la opción A): aviso de la barra con "trabajo de reparación" si la raíz es una reparación (prototipo V4.0); errorMessages compara el paso con undefined y el comentario dice que el error de un componente se ve en "Componentes"; aria-label de ItemCostCard igual al título; comentarios sin barras de más. E2E quotations 153/153.
- 2026-12-17 — Paso 10: HU cerrada. verificar --front completo en verde (315/315, paso 7) y rápida con e2e/quotations después de las correcciones (153/153). Sin commit: lo pide el desarrollador. No se volvió a correr el revisor-front después del paso 9b.
- 2026-12-17 — Segunda revisión: las 3 correcciones del paso 9b bien; hallazgo nuevo: ItemForm.tsx había quedado con el estilo por omisión de prettier (comillas dobles y ;). Se volvió al estilo del front (comillas simples, sin ;). assembly-components 23/23.
