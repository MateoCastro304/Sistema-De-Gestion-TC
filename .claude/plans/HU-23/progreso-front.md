# Progreso del front — HU-23 Registrar Orden de Compra

Estado: cerrada
Plan aprobado: sí (2026-12-17)
Rama: `feature/DTC-10-purchase-order-detail-frontend` (segunda parte; la primera, `feature/DTC-10-register-purchase-order-frontend`, ya está en `develop`)
HU: `docs/dominio/historias-de-usuario/sprint4/hu-23-registrar-orden-de-compra.md` (Jira: DTC-10; subtarea de front DTC-276)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`
Feature: `frontend/src/features/quotations/` (a confirmar en el plan) · E2E: `frontend/e2e/quotations/purchase-order/` (a confirmar en el plan) · `@sprint4`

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
Rutas relativas a `frontend/src/` salvo que digan otra cosa.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Mocks al día con el contrato: campos de adjudicación en ítems, `purchaseOrder`, conjunto mínimo, semilla Cotizada con fechas relativas a hoy, `POST …/purchase-order-documents`, `PUT` al almacenamiento, `…/confirm`, `POST …/purchase-order` y switch de falla | `features/quotations/types/quotation.ts` (tipos de la OC; ajuste aprobado), `features/requests/api/requests.db.ts` (COT-108 a COT-111; ajuste aprobado), `features/parts/api/parts.db.ts` (LSI-0001 a 0003 y AGP-0001 a 0003; ajuste aprobado), `domain/roles.ts` y `features/catalogs/panels/panels.ts` (módulo `purchaseOrders` y su URL; ajuste aprobado), `features/quotations/api/quotations.db.ts`, `features/quotations/api/quotations.mocks.ts` (`app/mocks/handlers.ts` solo si hiciera falta registrar algo nuevo) | `verificar.mjs --front --rapido` | ✅ | sí |
| 2 | Tests E2E (autor-e2e; rojo por la razón correcta) | `frontend/e2e/quotations/purchase-order/purchase-order.e2e.spec.ts`, `frontend/e2e/support/routes.ts`, `frontend/playwright.config.ts` | `verificar.mjs --front --rapido --e2e e2e/quotations/purchase-order` (rojo esperado) | ✅ | sí |
| 3 | API: subida del documento y registro; helper compartido de subida a la URL firmada | `features/quotations/api/quotations.api.ts`, `quotations.queries.ts`, `shared/api/signedUpload.ts` (nuevo), `features/requests/api/quotation-requests.api.ts` (pasa a usar el helper), `frontend/package.json` (script `test:e2e:sprint4`) | `verificar.mjs --front --rapido` | ✅ | sí |
| 4 | Componentes: schema del formulario, helpers (entrega en días hábiles, referencia OCI, control del documento), campos, tabla de ítems, resumen, modales (confirmar, vencida, salir sin registrar), mensajes de error y estilos | `features/quotations/schemas/purchase-order.schema.ts`, `features/quotations/utils/purchaseOrder.ts`, `features/quotations/utils/errorMessages.ts`, `features/quotations/components/PurchaseOrder*.tsx`, `styles/styles.css` | `verificar.mjs --front --rapido` | ✅ | sí |
| 5 | Pantalla y conexión: página, ruta, permiso `ERP` del módulo y su URL | `features/quotations/pages/PurchaseOrderPage.tsx`, `features/quotations/index.ts`, `app/router/index.tsx`, `app/layouts/AppLayout.tsx` (miga de pan) | `verificar.mjs --front --rapido --e2e e2e/quotations/purchase-order` (verde) y captura contra el prototipo | ✅ | sí |
| 6 | Verificación completa | — | `verificar.mjs --front` | ✅ | sí |
| 7 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/frontend-*.md`, `docs/testing/pruebas-frontend.md`, README de la feature | relectura contra el código | ✅ | sí |
| 8 | Revisión independiente | `revision-front.md` | veredicto del revisor-front | ✅ | sí |
| 8a | Corrección de la revisión: el test de la entrega pactada usa `row()` | `frontend/e2e/quotations/purchase-order/purchase-order.e2e.spec.ts` | `verificar.mjs --front --rapido --e2e e2e/quotations/purchase-order` | ✅ | sí |
| 8b | Corrección de la revisión: árbol y sección Sprint 4 de las pruebas | `docs/testing/pruebas-frontend.md` | relectura y revisor-front de nuevo | ✅ | sí |
| 9 | Cierre: `tests-front.md` y `progreso-front.md` finales, resumen | `.claude/plans/HU-23/**` | — | ✅ | sí |
| 10 | Segunda parte (la orden en el detalle de la cotización). Mocks y tipos: `history`, mensajes del backend, documento de la orden en `/files` | `features/quotations/types/quotation.ts`, `features/quotations/api/quotations.db.ts` y `quotations.mocks.ts`, `features/files/api/files.db.ts` y `files.mocks.ts`, `features/requests/api/requests.mocks.ts` | `verificar.mjs --front --rapido` con los E2E de quotations y requests | ✅ | 2026-12-24 |
| 11 | Tests E2E (autor-e2e; rojo por la razón correcta) | `frontend/e2e/quotations/purchase-order/purchase-order.e2e.spec.ts` | `verificar.mjs --front --rapido --e2e e2e/quotations/purchase-order` (rojo esperado) | ✅ | 2026-12-24 |
| 12 | Detalle: botón "Registrar orden de compra" (ERP, Cotizado), aviso si venció, tarjeta de la orden con sus OT (número con enlace), "Adjudicado / No adjudicado" por ítem e historial | `features/quotations/pages/QuotationDetailPage.tsx`, `components/DraftItems.tsx`, `PurchaseOrderCard.tsx` y `QuotationHistory.tsx` (nuevos), `api/quotations.mocks.ts`; sumados con aprobación: `features/files/index.ts`, `domain/workOrders.ts`, `WorkOrderStatusBadges.tsx`, `styles/styles.css`, `frontend-estructura.md` | `verificar.mjs --front --rapido --e2e e2e/quotations` y captura contra el prototipo | ✅ | 2026-12-24 |
| 13 | Cierre: verificación completa, README y guías | README de la feature, `docs/arquitectura/frontend-mocks.md`, `docs/testing/pruebas-frontend.md` | `verificar.mjs --front` | ✅ | 2026-12-24 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-17 — Alcance: la pantalla de la orden de compra va en su propia ruta y se prueba entrando por la URL. El botón "Registrar orden de compra" del detalle de la cotización (escenario 2) y la vuelta a ese detalle con los números de OT (escenario 1) quedan para cuando exista el detalle de la HU-15 (DTC-243, front de otra persona, en curso).

- 2026-12-17 — Al terminar (registro, "Volver", "Cancelar") se va al detalle de la cotización `/cotizaciones/:id`, como en el prototipo, aunque dé "no existe" hasta que esté la HU-15: "lo dejemos como linkeado y que tire el 404".
- 2026-12-17 — La ruta sigue al contrato: `/quotations/{id}/purchase-order` → `/cotizaciones/:id/orden-de-compra`.
- 2026-12-17 — Las dudas del analista se resuelven como se propusieron (contrato y prototipo; límites del contrato: 60 y 1000).
- 2026-12-17 — Ajuste del plan: los tipos de la OC pasan del paso 3 al paso 1 ("dale").
- 2026-12-17 — Ajuste del plan: el paso 1 suma cuatro solicitudes nuevas (COT-108 a COT-111) en `requests.db.ts` para la semilla Cotizada, sin tocar las que usan otros tests ("dale").
- 2026-12-17 — Ajuste del plan: el paso 1 suma seis piezas sin plano en `parts.db.ts` (Lácteos Sierras y Agro Pampa) y dos con plano de EDASA (EDA-PL-1201 y 1202, para COT-111-1), porque las existentes tienen conteos fijados por los E2E de HU-14.1 ("dale").
- 2026-12-17 — Ajuste del plan: el módulo `purchaseOrders` (ERP) de `domain/roles.ts` y su URL en `panels.ts` pasan del paso 5 al paso 1, porque los mocks autorizan con `MODULE_ROLES` ("dale").
- 2026-12-17 — Ajuste del plan: el paso 2 cambia `frontend/playwright.config.ts`: el proyecto `sprint-3` repetido (sin `channel`, del merge fb9dbb6) pasa a ser `sprint-4` (`@sprint4`), sin el cual no corre ningún E2E del sprint ("dale").
- 2026-12-17 — Ajuste del plan: el paso 3 suma el script `test:e2e:sprint4` en `frontend/package.json` (regla de los tests: cada sprint, su proyecto y su script) ("dale").
- 2026-12-17 — Ajuste del plan: el paso 5 toca `app/layouts/AppLayout.tsx` para la miga de pan "Cotizaciones / Cotizaciones / COT-x · Orden de compra" del prototipo ("dale").
- 2026-12-17 — Correcciones de la revisión aprobadas: 8a (autor-e2e cambia el XPath por `row()`) y 8b (`pruebas-frontend.md`: árbol y sección Sprint 4).
- 2026-12-17 — Al cerrar HU-23, antes de mergear a `develop`, se arreglan acá los 4 E2E de HU-13 que fallan, para que toda la suite quede en verde (decisión del desarrollador: "lo vamos a arreglar nosotros, pero cuando terminemos esto").

- 2026-12-24 — Segunda parte aprobada: el detalle de la HU-15 ya está en `develop`, así que se conecta la orden de compra. El número de OT lleva enlace a su detalle para quien accede a las órdenes de trabajo (el prototipo lo muestra como texto).
- 2026-12-24 — El botón "Volver" de todo el front va aparte, en `fix/back-navigation-frontend`, con el texto "Volver" (el prototipo pone el nombre del origen).

## Pendientes


- ✅ Resuelto en `fix/DTC-2-request-e2e-seed-frontend`: 4 E2E de HU-13 en `e2e/requests/quotation-requests` (líneas 210, 220, 323 y 351) ya fallan sin los cambios de HU-23: esperan 6 solicitudes y 2 encargados de cotización, y la semilla de `develop` tiene 12 y 3.

## Bitácora

- 2026-12-17 — Arranque desde la pausa de la HU-62. HU, contrato (Sprint 4) y prototipo (V4.0) resueltos; `node_modules` presente; rama creada por el desarrollador.
- 2026-12-17 — Cotejo con Jira: ok (2026-12-17). DTC-10 coincide con la HU en título, historia, sprint 4 y los 23 escenarios. Especificación delegada en analista-spec.
- 2026-12-17 — analista-spec: `escenarios.md` con 79 escenarios y 11 dudas. Las 1, 2, 3, 4, 5, 7, 8 y 9 las resuelven el contrato o el prototipo para el front; las 6, 10 y 11 son del backend. Quedan dos decisiones de pantalla para el desarrollador: a dónde se vuelve sin el detalle de la HU-15, y la ruta.
- 2026-12-17 — Plan completo escrito (tabla de pasos y `tests-front.md`). Esperando aprobación.
- 2026-12-17 — Plan aprobado ("dale"), con el helper de subida movido a `shared/`. Arranca el paso 1.
- 2026-12-17 — Paso 1 hecho. Verificación rápida en verde (lint, build) y E2E de `e2e/quotations` 188/188. Los E2E de `e2e/requests` dan 24/28: los 4 que fallan ya fallaban sin los cambios (probado apartándolos con `git stash`).
- 2026-12-17 — Paso 2 hecho. autor-e2e escribió 36 tests (y `detail.quotation` y `detail.purchaseOrder` en `routes.ts`); se le devolvió el selector de "Acceso denegado" (ambiguo) con la cita del patrón del proyecto. Rojo por la razón correcta: 31 fallan porque no existe la pantalla; los 5 de permisos ya pasan por el permiso de la ruta del paso 1. Textos de falla y de éxito confirmados en el prototipo (`fallaSim` y el aviso con tildes escapadas).
- 2026-12-17 — Paso 3 hecho. `shared/api/signedUpload.ts` (subida a la URL firmada, la usan solicitudes y cotizaciones), API y hooks de la orden de compra. Verificación rápida en verde; E2E de `e2e/requests` 12/16, los mismos 4 que ya fallaban (ahora sin duplicados, por el proyecto sprint-3 repetido que se quitó). El paso 7 documenta `signedUpload` en `frontend-shared.md`.
- 2026-12-17 — Paso 4 hecho. Schema con los mensajes de `validarOC`, helpers (días hábiles, OCI, vencimiento, conteo de componentes), errores de la API por campo, tarjetas "Orden de compra" e "Ítems a adjudicar", costado "Resumen", diálogos (resumen, vencida, salir sin registrar) y estilos del prototipo. El error de subida sigue el patrón de la solicitud (sin texto nuevo). Verificación rápida en verde.
- 2026-12-17 — Paso 5: página, `index.ts` y ruta. E2E de la feature 36/36. Se le devolvieron dos tests al autor-e2e (archivo de más de 50 MB en disco; fecha con el día de la semana, como `diaFecha` del prototipo). Captura comparada con el prototipo: coinciden tarjetas, textos y tabla; se corrigió el apagado de los ítems sin tildar (celda por celda), el total en una línea y la foto. Falta la miga de pan ("Sistema / Página no encontrada"): se pide el ajuste.
- 2026-12-17 — Paso 5 hecho. Miga de pan "Cotizaciones / Cotizaciones / COT-x · Orden de compra" como el prototipo; captura comparada otra vez. E2E de la feature 36/36.
- 2026-12-17 — Paso 6: `verificar.mjs --front` → lint ✅, build ✅, E2E 288/292. Los 4 que fallan son los de HU-13 que ya fallaban sin esta HU (Pendientes); todos los demás, sprints cerrados incluidos, en verde.
- 2026-12-17 — Paso 7 hecho: frontend-estructura.md (rol ERP, ruta, canOpen con :id), frontend-shared.md (signedUpload), frontend-mocks.md (sección Orden de compra), pruebas-frontend.md (sprint 4, sprints cerrados) y README de quotations.
- 2026-12-17 — Paso 8: revisor-front "requiere cambios" en 2 puntos: (6) el test de la entrega pactada ubica las filas con XPath por clase CSS en vez de `row()`; (7) `pruebas-frontend.md` no lista el spec nuevo en el árbol ni tiene la sección "Sprint 4". Se proponen como pasos 8a y 8b.
- 2026-12-17 — Paso 8a hecho: el test de la entrega pactada usa `row()`. E2E de la feature 36/36.
- 2026-12-17 — Paso 8b hecho: pruebas-frontend.md con el spec en el árbol y la sección Sprint 4 (cotejada con los títulos de los 36 tests). Segunda vuelta del revisor-front.
- 2026-12-17 — Paso 8: segunda vuelta del revisor-front, "lista para cerrar". Verificación rápida con los E2E de la feature en verde.
- 2026-12-17 — Paso 9: HU cerrada. tests-front.md con conteo real (70 filas: 36 E2E, 28 sin test, 6 ya cubiertos). Sigue, fuera de la HU, el arreglo de los 4 E2E de HU-13 (decisión del desarrollador).
- 2026-12-17 — Pendiente resuelto: los 4 E2E de HU-13 se arreglaron en `fix/DTC-2-request-e2e-seed-frontend` (ver la bitácora de HU-13). Suite completa 292/292.
