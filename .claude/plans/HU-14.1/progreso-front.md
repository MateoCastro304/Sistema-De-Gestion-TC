# Progreso del front — HU-14.1 Registrar ítem de cotización

Estado: cerrada
Plan aprobado: sí (2026-12-07)
Rama: feature/DTC-228-register-quote-item-frontend
HU: `docs/dominio/historias-de-usuario/sprint3/hu-14.1-registrar-item-de-cotizacion.md` (Jira: DTC-228)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`
Feature: `frontend/src/features/quotations/` (+ `features/parts/` para la búsqueda de piezas) · E2E: `frontend/e2e/quotations/items/` · `@sprint3`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests E2E (frontend/e2e/) quedan reservados al autor-e2e (hook guardia, G13).
  - escenarios.md es el mismo que usa la HU de backend: si ya existe, se reutiliza.
-->

## Pasos

Contrato → selects → mocks → tests → pantalla.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Completar el contrato §3.13 (con autorización expresa del texto) y poner al día `escenarios.md` (analista-spec) | `docs/api-contract/API_CONTRACT_SPRINT_3.md`, `docs/seguimiento/inconsistencias-documentales.md`, `.claude/plans/HU-14.1/escenarios.md` (propuesta en `propuesta-contrato.md`) | relectura; las filas ⚠ quedan resueltas | ✅ | 2026-12-07 |
| 2 | Selects: hover de las opciones con la rayita azul a la izquierda (como las filas del prototipo) | `shared/components/ui/Select.tsx` (si hace falta), `styles/styles.css` | `verificar.mjs --front` (todos los E2E: el Select está en todas las features) + capturas contra el prototipo | ✅ | 2026-12-07 |
| 3 | Mocks: piezas (búsqueda, sin plano), alta/edición/baja de ítems con su cálculo, guardia de `/api/factories*` sin tapar `/parts`; proveedores 7-12 en la semilla; tabla de materiales a `materials.db.ts` y `search` en `GET /materials` | `features/parts/api/parts.db.ts`, `parts.mocks.ts`, `features/quotations/api/quotations.db.ts`, `quotations.mocks.ts`, `app/mocks/handlers.ts`, `catalogs/suppliers/api/suppliers.db.ts`, `catalogs/materials/api/materials.db.ts`, `materials.mocks.ts` | `verificar.mjs --front --rapido` | ✅ | 2026-12-07 |
| 4 | Tests E2E (autor-e2e; fallan en rojo por la razón correcta) y conteos de Proveedores con la semilla nueva | `frontend/e2e/quotations/items/**`, `e2e/support/routes.ts`, `e2e/catalogs/suppliers/suppliers.e2e.spec.ts` | `verificar.mjs --front --rapido --e2e e2e/quotations/items` (rojo esperado) | ✅ | 2026-12-07 |
| 5 | API: tipos, `*.api.ts`, keys y queries de piezas e ítems | `features/parts/types/**`, `parts/api/parts.api.ts`, `parts.keys.ts`, `parts.queries.ts`, `parts/index.ts`, `features/quotations/types/quotation.ts`, `quotations/api/quotations.api.ts`, `quotations.keys.ts`, `quotations.queries.ts` | `verificar.mjs --front --rapido` | ✅ | 2026-12-07 |
| 6 | Componentes I: schema del ítem, pasos "Tipo, pieza y cantidad" (búsqueda, sin plano, archivos) | `quotations/schemas/item.schema.ts`, `quotations/components/` (`ItemSteps`, `ItemDrawing`, `ItemTypeAndFiles`, `ItemPartField`, `ItemGeneralFields`, `OptionCard`, `usePartLookup`), `quotations/utils/errorMessages.ts`, `utils/itemText.ts`, `utils/documents.ts` (+ `RequestDocuments.tsx` y `utils/format.ts` reutilizan), `styles/styles.css` | `verificar.mjs --front --rapido` | ✅ | 2026-12-07 |
| 7 | Componentes II: material, procesos propios, tercerizados, pintura, repuestos, costos y altas rápidas | `quotations/components/` (planos, sin subcarpeta), `quotations/utils/item-costs.ts`, `styles/styles.css`, `catalogs/{materials,suppliers,process-types}/index.ts` (exportar hooks de listado y alta) y `materials/types/material.ts` (`search`) | `verificar.mjs --front --rapido` | ✅ | 2026-12-07 |
| 8 | Pantalla y conexión: carga guiada (alta y edición), consulta de tercerizaciones, aviso de cantidad, borrador con "Agregar ítem" / "Editar" / "Eliminar" y su confirmación, rutas | `quotations/pages/ItemPage.tsx`, `quotations/components/DraftItems.tsx`, `DeleteItemModal.tsx`, `quotations/index.ts`, `app/router/index.tsx` | `verificar.mjs --front --rapido --e2e e2e/quotations/items` (verde) + capturas contra el prototipo | ✅ | 2026-12-07 |
| 9 | Verificación completa | — | `verificar.mjs --front` | ✅ | 2026-12-07 |
| 10 | Documentación descriptiva (`rules/docs.md`) | `frontend-estructura.md`, `frontend-shared.md`, `frontend-mocks.md`, `pruebas-frontend.md`, README de `quotations` y `parts` | relectura contra el código | ✅ | 2026-12-07 |
| 11 | Revisión independiente | `revision-front.md` | veredicto del revisor-front | ✅ | 2026-12-08 |
| 12 | Cierre: `tests-front.md` y `progreso-front.md` finales, resumen | `.claude/plans/HU-14.1/**` | — | ✅ | 2026-12-08 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-07 — El prototipo vigente (3.2) es la fuente de verdad para las dudas de pantalla ("fijate como está en el prototipo").
- 2026-12-07 — Duda 1 (acentos en el plano): "vale lo que dice el contrato" (se quitan los acentos).
- 2026-12-07 — Duda 6 (unidad del material): la elige el EC, como en el prototipo (select kg / m) y el contrato D-62.
- 2026-12-07 — Duda 8 (límites): "tomalos como están" (los de D-77/P-06).
- 2026-12-07 — Aprobadas ("si, aprobado") las resoluciones desde el prototipo:
  - 2: total en cero solo por redondeo → error de validación, no se registra.
  - 3: referencia inexistente → mensaje de error genérico (fallback de `ApiError`).
  - 4: un único bloque de material; la pantalla nunca manda dos.
  - 5: la foto se muestra solo si la pieza la trae; hoy el contrato no la manda → sin imagen.
  - 7: el front muestra el `issuedQuotationCount` que manda el servidor.
  - 9: pintura opcional en el alta; la pantalla siempre manda la pintura completa.
  - 10: no se testean combinaciones de errores simultáneos.
  - 11: si hay coincidencia exacta gana esa (misma pieza o variante); si no, "otra revisión".
- 2026-12-07 — Pedido nuevo: todos los selects de la aplicación con el estilo del prototipo. Lo que le gusta:
  "cuando pasás por encima, aparece una rayita azul a la izquierda". En el prototipo 3.2 ese efecto es el
  hover de las filas de los listados (`background:#f6f8fc; box-shadow: inset 4px 0 0 #3b5998`); sus selects
  son nativos. Paso 2: llevar ese hover a las opciones de nuestro `Select` (sin volver al nativo).
- 2026-12-07 — Plan aprobado ("por el resto apruebo el plan").
- 2026-12-07 — Pedido nuevo: completar lo que falta en el contrato (códigos de error de las dudas 2, 3, 4, 9, 10) para que el resto del equipo trabaje tranquilo. Forma a acordar.

## Pendientes

- (ninguno)

## Bitácora

- 2026-12-07 — Arranque: rama creada por el desarrollador; no hay `escenarios.md`, se delega en analista-spec.
- 2026-12-07 — analista-spec escribió `escenarios.md` (107 escenarios + 6 resueltos en el cliente) y devolvió 11 dudas; se presentan al desarrollador.
- 2026-12-07 — Paso 1: autorizado ("dale") y aplicado C1-C6 de `propuesta-contrato.md` (contrato §3.13, §5.3, §7.4; DOC-23). analista-spec actualizó `escenarios.md` (139 escenarios: 3b y 108-138 nuevos) y dejó 2 dudas abiertas (precedencia dentro del paso 7 del alta; en qué paso cae la pintura incompleta del `PATCH`). `tests-front.md` puesto al día (54 E2E, 77 —, 15 →).
- 2026-12-07 — Paso 1: las 2 dudas resueltas por el desarrollador ("me parecen bien esas dos cosas") y agregadas al contrato; escenarios.md en 140 escenarios (fila 139 nueva), sin dudas abiertas. Paso 1 cerrado.
- 2026-12-07 — Contrato commiteado aparte a pedido del desarrollador (4bd4498). Paso 2 aprobado y hecho: `.select__option--active` con el hover de las filas del prototipo (`--rp-fila-hover` + rayita `--rp-acento` de 4 px); `verificar.mjs --front` en verde (155/155); capturas de la app y del prototipo comparadas.
- 2026-12-07 — Paso 3: ajuste aprobado ("dale, aprobado": proveedores 7-12, `materials.db.ts`, conteos de Proveedores en el paso 4). Mocks hechos; `--rapido` en verde; prueba de humo con peticiones reales (búsquedas, alta, 409 de pieza y de archivo, 422, orden de validaciones, PATCH, baja) coincide con el contrato. Proveedores E2E: 2 de 5 en rojo por la semilla, como se previó. Además: `GET /materials` no tenía `search` (contrato §3.6, Sprint 3) y se agregó.
- 2026-12-07 — Paso 4: autor-e2e escribió 41 tests en `e2e/quotations/items/items.e2e.spec.ts`, rutas en `routes.ts` y puso al día Proveedores (5/5 en verde). Ítems: 39 en rojo por la razón correcta (no existen "Agregar ítem", "Editar", "Eliminar"); 2 pasan (71 y 75: comprueban ausencia o acceso denegado). Supuestos de pantalla del autor anotados para el paso 6-8.
- 2026-12-07 — Paso 4 aprobado ("dale"); el esc. 16 queda con un solo archivo. Paso 5 hecho: `features/parts` (tipos, api, keys, queries, index; `Part` pasa a ser de parts y quotations lo re-exporta), cuerpos de alta y PATCH del ítem en `quotation.ts`, `createItem`/`updateItem`/`deleteItem` y sus hooks (invalidan piezas y la solicitud). `quotations.keys.ts` no hizo falta tocarlo. `--rapido` en verde. Para el paso 7 hará falta exportar hooks de los catálogos (materiales, proveedores, tipos de proceso) por sus `index.ts` y `search` en `MaterialListParams`: se propone en el corte.
- 2026-12-07 — Paso 5 aprobado ("dale") junto con el ajuste del paso 7 (exportar hooks de los catálogos y `search` en materiales). Paso 6 hecho: esquema del ítem (valores, validación por paso con los mensajes del prototipo, cuerpos de alta y PATCH), componentes del primer paso y `itemFieldErrors`. Novedades: los componentes van planos en `components/` (ESLint no deja salir dos carpetas con `../../`); `partLabel` sale de `utils/format.ts` (ya estaba como `partReference`); los helpers de archivos pasan a `utils/documents.ts` para compartirlos con `RequestDocuments`; estilos en `styles.css`; las piezas sin plano se ven como lista debajo del buscador (el prototipo usa un datalist); "Ver en grande" del plano no se hace (no es de esta HU). `--rapido` en verde.
- 2026-12-07 — Paso 6 aprobado ("dale"). Paso 7 hecho: pasos Material, Procesos propios, Tercerizados, Pintura, Repuestos y Costos; tarjeta "Costo del ítem"; altas rápidas (material con `MaterialFormModal` + `onCreated`, proveedor y tipo de proceso en modales propios); `utils/item-costs.ts`; catálogos exportan sus hooks; `search` en `MaterialListParams`. Novedad: `MaterialFormModal` suma `onCreated` y `successMessage` (reutilizado, no duplicado); `suppliers` exporta `SUPPLIER_TYPE_LABELS`; si la API del dólar no responde, el alta rápida del tipo de proceso usa el valor del dólar del borrador. Para el paso 8: dos tests contradicen al prototipo ("Quitar" exacto en las filas; "$ 99.999,99" en Costos, que el prototipo no muestra). `--rapido` en verde.
- 2026-12-07 — Paso 7 aprobado ("dale"). Paso 8 hecho: `ItemPage` (alta y edición en 7 pasos, consulta de tercerizaciones, cancelar con confirmación), `DeleteItemModal`, `DraftItems` con "+ Agregar ítem", "+ Agregar el primer ítem", "Editar ítem N" y "Eliminar ítem N", rutas `/cotizar/borrador/:id/items/nuevo` y `/:itemId`; `components/useItemCatalogs.ts` (nuevo: pide proveedores y tipos de proceso al abrir la carga). Siete correcciones de tests delegadas al autor-e2e con la cita del prototipo (Quitar N, Editar/Eliminar ítem N, Confirmar ítem en la edición, 99.999,99 en la fila, selectores ambiguos, total del esc. 23).  `--rapido --e2e e2e/quotations` 94/94.
- 2026-12-07 — El desarrollador autorizó cambiar el contrato para la baja de un ítem: D-97, la pieza de cada ítem trae `otherItemCount` (otros ítems con la pieza, de cualquier cotización y estado). Hecho en el paso 8: contrato (§3.13 recurso pieza, recurso ítem, baja, ejemplos, D-97), `parts/types/part.ts` (`ItemPart`), `parts/index.ts`, `quotations/types/quotation.ts`, `quotations.db.ts` (lo calcula) y `DeleteItemModal` (lo usa). Las fallas sueltas de E2E venían de un servidor de Vite de las capturas que quedó prendido. `--rapido --e2e e2e/quotations` 94/94.
- 2026-12-07 — Paso 8 aprobado y contrato commiteado (79798c2). Paso 9: `verificar.mjs --front` dio lint y build en verde y E2E 179/196, 192/196 y 190/196 (con CI=1) en tres corridas, con fallas distintas cada vez. Causa en el log: los mocks no arrancan en algún momento de la corrida ("Failed to fetch dynamically imported module …/mocks/browser.ts") y los pedidos salen al backend apagado (ECONNREFUSED). Por área, todo verde: auth 23/23, catalogs 79/79, quotations 94/94 (196). Se le consulta al desarrollador.
- 2026-12-07 — Causa de la falla intermitente (opción 2 elegida por el desarrollador): la traza de una corrida con 5 fallas muestra `net::ERR_NETWORK_CHANGED` en los módulos de los mocks. Chrome corta los pedidos en curso cuando Windows avisa un cambio de red (adaptador virtual de WSL o Wi-Fi), aunque sean a localhost. Si le toca al import de `mocks/browser.ts`, la app arranca sin mocks y le pega al backend apagado. No es código de la HU. Se proponen arreglos al desarrollador.
- 2026-12-07 — Arreglo aprobado por el desarrollador, fuera de la HU: `src/app/main.tsx` recarga la página una vez si los mocks no cargan (probado forzando la falla: una vez recarga y carga; dos veces sigue sin mocks) y `playwright.config.ts` reintenta una vez también fuera de CI. Paso 9 ✅: `verificar.mjs --front` lint, build y E2E 196/196, sin reintentos ni fallas de mocks. Marca guardada.
- 2026-12-07 — Paso 10 ✅: `frontend-estructura.md` (estado de `quotations` y `parts`, rutas del ítem), `frontend-mocks.md` (recarga de los mocks, piezas, materiales, decisiones de los ítems), `pruebas-frontend.md` (archivo y fila de los 41 tests, reintento), README de `quotations` y README nuevo de `parts`, comentario de `QuotationDraftPage.tsx`. `frontend-shared.md` sin cambios: no se tocó nada de `shared/`. `--rapido` lint y build en verde.
- 2026-12-07 — Revisión 1: requiere cambios (puntos 1, 2 y 6). Pasos 11.1 a 11.3 aprobados y hechos: `utils/item-costs.ts` → `itemCosts.ts` (imports y README); `ItemCostCard` usa `ValueOrDash`; `ItemPaintingStep` usa `TrashButton` y `TrashButton` (shared) se anuncia con `label` cuando el texto visible es distinto (documentado en `frontend-shared.md`; el único uso con texto que había, Proveedores, no cambia); `tests-front.md` con las filas HU 11 (foto) y HU A20, la fila 79 corregida y su nota en "Faltan en los mocks". `verificar.mjs --front` lint, build y E2E 196/196, marca guardada.
- 2026-12-08 — Revisión 2: requiere cambios (punto 2, el guion a mano de ItemCostsStep). Paso 11.4 aprobado y hecho: el subtítulo de "Resumen de costos" usa ValueOrDash. --rapido --e2e e2e/quotations 94/94; verificación completa en el corte.
- 2026-12-08 — Revisión 3: lista para cerrar. Paso 11 ✅.
- 2026-12-08 — Paso 12 ✅: tests-front.md con el estado final y el conteo real. HU cerrada. Sin commitear: el desarrollador decide los commits.
