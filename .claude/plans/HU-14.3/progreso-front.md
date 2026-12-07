# Progreso del front — HU-14.3 Aplicar Condiciones Comerciales

Estado: cerrada (ajuste al prototipo 3.2 incluido)
Plan aprobado: sí (2026-12-06)
Rama: feature/DTC-229-apply-commercial-conditions-frontend
HU: `docs/dominio/historias-de-usuario/sprint3/hu-14.3-aplicar-condiciones-comerciales.md` (Jira: DTC-229)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`
Feature: `frontend/src/features/quotations/` · E2E: `frontend/e2e/quotations/commercial-conditions/` · `@sprint3`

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
| 1 | Mocks al día con el contrato: `PUT /quotations/{id}/commercial-conditions` (validaciones, 404, 409, 422, permisos), tipo del cuerpo, semilla COT-113-1 y COT-112-1 con sus solicitudes | `features/quotations/api/quotations.mocks.ts`, `quotations.db.ts`, `features/quotations/types/quotation.ts` (solo el tipo del cuerpo), `features/requests/api/requests.db.ts` (solicitudes 113 y 112) | `verificar.mjs --front --rapido` | ✅ | 2026-12-06 |
| 2 | Tests E2E (los escribe el autor-e2e; se muestran y fallan en rojo por la razón correcta) | `frontend/e2e/quotations/commercial-conditions/**`, `e2e/support/routes.ts` | `verificar.mjs --front --rapido --e2e e2e/quotations/commercial-conditions` (rojo esperado) | ✅ | 2026-12-06 |
| 3 | API: `saveCommercialConditions` y `useSaveCommercialConditions` | `features/quotations/api/quotations.api.ts`, `quotations.queries.ts` | `verificar.mjs --front --rapido` | ✅ | 2026-12-06 |
| 4 | Componentes: schema del formulario, vista previa de precios, secciones del formulario, resumen y "Confirmar condiciones"; mensajes de error | `features/quotations/schemas/commercial-conditions.schema.ts`, `utils/pricing.ts`, `utils/errorMessages.ts`, `components/ConditionsForm.tsx`, `ItemDiscountRow.tsx`, `ConditionsPreview.tsx`, `ConfirmConditionsModal.tsx` | `verificar.mjs --front --rapido` | ✅ | 2026-12-06 |
| 5 | Pantalla y conexión: página, ruta, botón "Cargar/Editar condiciones" y descuentos por ítem en la sección del borrador, "Ir a condiciones comerciales" en "No se puede emitir", `index.ts`, estilos; captura contra el prototipo | `features/quotations/pages/CommercialConditionsPage.tsx`, `index.ts`, `components/CommercialConditions.tsx`, `components/IssueModal.tsx`, `app/router/index.tsx`, `styles/styles.css`, `utils/format.ts` y `components/DraftItems.tsx` (ajuste aprobado: partReference) | `verificar.mjs --front --rapido --e2e e2e/quotations/commercial-conditions` (verde) y `--e2e e2e/quotations/quotations` | ✅ | 2026-12-06 |
| 6 | Verificación completa | — | `verificar.mjs --front` | ✅ | 2026-12-06 |
| 7 | Documentación descriptiva (`rules/docs.md`) | `features/quotations/README.md`, `docs/arquitectura/frontend-estructura.md`, `frontend-mocks.md`, `docs/testing/pruebas-frontend.md` | relectura contra el código | ✅ | 2026-12-06 |
| 8 | Revisión independiente | `revision-front.md` | veredicto del revisor-front | ✅ | 2026-12-06 |
| 8a | Corrección de la revisión: devolver "Los archivos de la documentación vienen sin vista previa (`NO_PREVIEW`)." al bullet de la semilla del prototipo; repetir 6, 7 y 8 | `docs/arquitectura/frontend-mocks.md` | `verificar.mjs --front`, revisor-front | ✅ | 2026-12-06 |
| 9 | Cierre: `tests-front.md` y `progreso-front.md` finales, resumen | `.claude/plans/HU-14.3/**` | — | ✅ | 2026-12-06 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Ajuste al prototipo 3.2 (después del cierre)

Plan aprobado: sí (2026-12-06), sin el ícono de la ventana de confirmación.

Pedido del desarrollador (2026-12-06): igualar la pantalla al prototipo `Castro Torneria - Prototipo (un solo archivo) 3.2.html` (entró el 5/12; `fuente/` es del 4/12 y no tiene estos cambios). Se trabaja en `develop`, a pedido explícito del desarrollador.

| N | Paso | Archivos | Verificación | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| A1 | Tests al día con la 3.2 (autor-e2e), en rojo | `e2e/quotations/commercial-conditions/commercial-conditions.e2e.spec.ts` | rápida + E2E de la feature: fallan solo los nuevos | ✅ | plan 2026-12-06 |
| A2 | Panel Resumen como la 3.2 | `ConditionsPreview.tsx`, `utils/pricing.ts`, `styles.css` | rápida + E2E de la feature | ✅ | 2026-12-06 |
| A3 | Formulario: ítem en recuadro, botones dentro de la seña, Quitar en celular | `ConditionsForm.tsx`, `ItemDiscountRow.tsx`, `CommercialConditionsPage.tsx`, `styles.css` | rápida + E2E de la feature | ✅ | 2026-12-06 |
| A4 | Confirmación: datos en recuadro gris | `ConfirmConditionsModal.tsx`, `styles.css` | rápida + E2E de la feature | ✅ | 2026-12-06 |
| A5 | Etiqueta "Desc. − N %" en la tabla de ítems del borrador | `DraftItems.tsx`, `styles.css` | rápida + E2E de la feature y de HU-14 | ✅ | 2026-12-07 |
| A6 | Verificación completa, docs y revisor-front | README de la feature, `revision-front.md` | completa | ✅ | 2026-12-07 |
| A7 | Commit (push y merge los hace el desarrollador) | — | git status limpio | ✅ | 2026-12-07 |


## Decisiones del desarrollador

- 2026-12-06 — Dudas del analista aceptadas: (1) solo se editan cotizaciones en Borrador (contrato, 409 QUOTATION_NOT_DRAFT); (8) ítem sin descuento → montos de descuento en 0; (9) cualquier EC puede, no solo el responsable; (5) los porcentajes se validan en el formulario con hasta dos decimales; (4) tope de 200 caracteres en condición de pago y motivo; (2) precedencia de errores: solo backend, se reporta.
- 2026-12-06 — (7) "las validaciones se tienen que hacer tanto en el front como en el back": la pantalla valida antes de enviar y además muestra el 400/422 del servidor. Sin ítems, el botón de condiciones comerciales no aparece ("se cotiza por item").
- 2026-12-06 — (3) "la regla dice que el descuento es solo en los items principales, entonces lo hagamos así": descuento por ítem solo en las filas de primer nivel.
- 2026-12-06 — (6) "si deja todos espacios en blanco, es lo mismo que esté vacío, no se puede enviar así": se recorta y cuenta como vacía.
- 2026-12-06 — Plan aprobado ("con esto mandate con el plan"). (1) Sin ítems: el botón se ve deshabilitado con la nota, como el prototipo ("me parece bien seguir el prototipo"). (2) Se agrega "Ir a condiciones comerciales" en "No se puede emitir". (3) Semilla: solicitudes 113 (EDASA) y 112 (Tecnovial) con los borradores COT-113-1 y COT-112-1.

## Pendientes

- Dudas 2 a 6 del contrato (precedencia de errores, ítem que no es de primer nivel, más de 200 caracteres, más de dos decimales, `paymentTerms` ausente/`null`/espacios): agregadas a `API_CONTRACT_SPRINT_3.md` §3.14 el 2026-12-07, con autorización única del desarrollador (pedido del scrum master). Siguen lo que ya hacían la pantalla y el mock.

## Bitácora

- 2026-12-06 — Arranque: rama creada desde develop actualizado; progreso-front.md creado.
- 2026-12-06 — analista-spec: escenarios.md con 42 escenarios y 9 dudas; se presentan al desarrollador.
- 2026-12-06 — Dudas A, B y C (7, 3 y 6) decididas. Plan escrito: tests-front.md (24 E2E previstos) y tabla de pasos; se presenta para aprobación.
- 2026-12-06 — Paso 1 hecho: PUT de condiciones comerciales en el mock, tipo del cuerpo, semilla COT-113-1 y COT-112-1 (solicitudes 113 y 112). lint y build en verde; E2E de HU-14 29/29.

- 2026-12-06 — Paso 2 hecho: autor-e2e escribió 24 tests (commercial-conditions.e2e.spec.ts) y detail.commercialConditions en routes.ts. 18 en rojo por la razón correcta (falta la pantalla), 6 pasan desde ya (esc. 36 y permisos). Faltan en los mocks: nada.

- 2026-12-06 — Paso 3 hecho: saveCommercialConditions (PUT) y useSaveCommercialConditions (deja la cotización en la caché y refresca la solicitud). lint y build en verde.

- 2026-12-06 — Paso 4 hecho: schema (commercial-conditions.schema.ts), vista previa (utils/pricing.ts), conditionsErrorMessage, ConditionsForm, ItemDiscountRow, ConditionsPreview y ConfirmConditionsModal. lint y build en verde. Propuesto para el paso 5: mover partReference de DraftItems.tsx a utils/format.ts para mostrar la pieza en cada fila de descuento (prototipo).

- 2026-12-06 — Ajuste aprobado para el paso 5: mover partReference a utils/format.ts ("está bueno que referencie qué pieza es").

- 2026-12-06 — Paso 5 hecho: CommercialConditionsPage en /cotizar/borrador/:id/condiciones, botón Cargar/Editar condiciones (deshabilitado sin ítems) y descuentos por ítem en la sección del borrador, "Ir a condiciones comerciales" en No se puede emitir, partReference en utils/format.ts, estilos. E2E condiciones 24/24, HU-14 29/29. La sección navega sola: no hizo falta tocar QuotationDraftPage. Captura contra el prototipo no tomada (permiso denegado): queda para revisión manual.

- 2026-12-06 — Paso 5 aprobado con un cambio ("hacelo como el prototipo y seguí"): "Quitar" con la letra azul del prototipo (#0f3483); el fondo celeste ya era el de los botones secundarios.

- 2026-12-06 — Paso 6 hecho: verificar.mjs --front en verde (lint, build, E2E 155/155, todos los sprints).

- 2026-12-06 — Paso 7 hecho: README de quotations, frontend-estructura.md (estado y ruta), frontend-mocks.md (semilla nueva y decisiones del PUT), pruebas-frontend.md (árbol y fila del Sprint 3). Queda vieja la doc de QuotationDraftPage.tsx ("condiciones en solo lectura… HU-14.3"): fuera del plan, se propone corregirla.

- 2026-12-06 — Aprobado: corregido el comentario de QuotationDraftPage.tsx (fuera del plan, solo el comentario).

- 2026-12-06 — Paso 8 hecho: revisor-front "requiere cambios: 1 punto (7)": en frontend-mocks.md la línea de NO_PREVIEW quedó colgando del bullet nuevo. Se propone el paso 8a.

- 2026-12-06 — Paso 8a hecho: frase de NO_PREVIEW devuelta a su bullet. verificar.mjs --front 155/155 (antes, 2-3 timeouts del Sprint 2 en process-types que pasan solos: inestables con carga, ajenos a la HU). revisor-front, segunda vuelta: "Lista para cerrar".

- 2026-12-06 — Paso 9: cierre. tests-front.md final (24 E2E en verde, 4 escenarios sin test más la parte del 400 del 23). Pendiente: comparación visual con el prototipo (manual) y reportar las inconsistencias del contrato.
- 2026-12-06 — Después del cierre, pedido del desarrollador ("el botón de quitar de la seña está todo roto… que quede igual que los de los descuentos por ítem"): la fila de la seña usa la misma grilla de tres columnas, con el lugar del motivo vacío, como el prototipo. E2E condiciones 24/24.
- 2026-12-06 — A1: autor-e2e pasó el resumen a la 3.2 (esc. 1 y 9) y agregó la etiqueta "Desc. − N %" (esc. 18). 21/24: fallan los 3 tests tocados, porque los textos nuevos todavía no están en pantalla.
- 2026-12-06 — A2: Resumen como la 3.2 (ítems numerados con su descuento propio, descuento general y por ítem separados, total de descuentos, seña en recuadro). `pricing.ts` suma `itemDiscountAmount`, `generalDiscountTotal` e `itemDiscountTotal`. El autor-e2e corrigió el conteo de "$ 99.999,99" a 3 (el subtotal también da 99.999,99, contrato l. 3696 y 4479). E2E 23/24: falta solo la etiqueta de la tabla (A5).
- 2026-12-06 — A3: cada ítem en recuadro con pieza · cantidad · costo a la derecha y la línea en azul; Cancelar y "Ver resumen y confirmar" al pie de la tarjeta de la seña (prop `actions` de `ConditionsForm`); "Quitar" en celular con su ancho. E2E 23/24 (falta A5).
- 2026-12-06 — A4: datos de "Confirmar condiciones" en recuadro gris (`issue-summary--boxed`, solo en esta ventana). Una corrida dio 17/24 por tiempos con la máquina cargada; repetida, 23/24 (falta A5).
- 2026-12-07 — A5: etiqueta "Desc. − N %" bajo la descripción del ítem con descuento propio en la tabla del borrador (`DraftItems.tsx`). E2E de cotizaciones 53/53 (incluye HU-14).
- 2026-12-07 — A6: verificación completa 155/155; README de la feature al día (sigue la 3.2). Revisor-front: requirió cambios por una copia cortada en `tests-front.md` (resto de un `printf` fallido); corregido, segunda vuelta "lista para cerrar".
- 2026-12-07 — A7: commit del ajuste en develop; push lo hace el desarrollador.
