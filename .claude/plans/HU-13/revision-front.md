# Revisión del front — HU-13 Registrar Solicitud de Cotización

Escrito por: revisor-front · 2026-12-07 (2.ª vuelta)
Archivos revisados: `frontend/src/features/requests/**` (con foco en `pages/NewQuotationRequestPage.tsx`, `pages/QuotationRequestsPage.tsx`, `components/QuotationRequestForm.tsx`, `utils/errorMessages.ts`, `api/quotation-requests.queries.ts`, `README.md`), `frontend/e2e/requests/quotation-requests/quotation-requests.e2e.spec.ts`, `docs/testing/pruebas-frontend.md`, `.claude/plans/HU-13/progreso-front.md`. El resto de la lista de la 1.ª vuelta (`http.ts`, router, layout, handlers, roles, panels, mocks de catálogos, estilos, Playwright, `docs/arquitectura/frontend*.md`) no cambió en el paso 10 (`git status` igual; bitácora 2026-12-07, paso 10 y paso 7 de la 2.ª vuelta).

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Estructura: `index.ts` entre features, `app/providers`, imports `@/`, nombres, ruta/menú/panel | ✅ | Sin cambios respecto de la 1.ª vuelta. Las correcciones no agregan imports nuevos entre features: `QuotationRequestsPage.tsx:7-8` usa `@/domain/roles` y `@/app/providers/SessionContext`; `NewQuotationRequestPage.tsx:2-4` sigue con `app/providers`, `shared` y `assets`. |
| 2 | `rules/frontend.md`: `shared/`, `http`, `ApiError`, `canAccess()`/`MODULE_ROLES`, estilos, accesibilidad, castellano | ✅ | El "‹ Solicitudes" es un `<button type="button" className="back-link">` con texto visible y el ícono `aria-hidden` (`NewQuotationRequestPage.tsx:67-72`); sigue el patrón existente de `ProcessTypeDetailPage.tsx:71`. `uploadErrorMessage` decide con `isApiError` y `details` (`errorMessages.ts:48-53`). El "+ Registrar solicitud" del vacío usa `canCreate = canAccess(roles, 'requestsCreate')` (`QuotationRequestsPage.tsx:27,77`). `EmptyState` y `Button` de `shared/`. |
| 3 | Contrato: endpoints, campos, parámetros, errores tratados, nada fuera del alcance (§8) | ✅ | Corregido el aviso de subida fallida: `NewQuotationRequestPage.tsx:37` pasa `fileName` y `errorMessages.ts:49-52` toma `details[0].message` (los textos de contrato §3.15 L5196-5198, iguales a los del mock `quotation-requests.mocks.ts:222,231,236`) y, si no nombran el archivo ("Se admite un solo PDF…", red, `FILE_NOT_UPLOADED`, `FILE_SIZE_MISMATCH`), antepone «nombre»:. Cumple "el formulario informa cuál es" (contrato L3379-3380). `fileName` sale de `document.file.name` (`quotation-requests.queries.ts:104`). |
| 4 | Mocks: responden como el contrato, helpers de `shared/mocks/`, `authorize`, registrados, no exportados | ✅ | Sin cambios en el paso 10; vale lo de la 1.ª vuelta. |
| 5 | Prototipo: títulos, rótulos, botones, mensajes y avisos (salvo §8 o decisión registrada) | ✅ | (a) "‹ Solicitudes" llama al mismo `cancel()` del formulario (`QuotationRequestForm.tsx:117-121,127`): sin nada cargado vuelve directo, con datos o archivos abre "Cancelar solicitud", como `cancelarSol()` (dc.html:3293). (b) Vacío por búsqueda: "No hay solicitudes que coincidan con la búsqueda." + "Revisá cómo está escrito o buscá por N.º de pedido." + "Limpiar búsqueda" secundario (`QuotationRequestsPage.tsx:59-72`; dc.html:3199 y `sinresS` en dc.html:1868). Vacío inicial: `vacioT`/`vacioS` y "+ Registrar solicitud" solo para quien puede (`QuotationRequestsPage.tsx:73-81`; dc.html:1868, 3198). |
| 6 | Escenarios y tests: cada escenario en `tests-front.md`, ninguno borrado ni reescrito, `rules/frontend-tests.md`, ningún test debilitado | ✅ | El spec sigue con 16 tests con `[DTC-2][CU-13]` y `@sprint3` (`quotation-requests.e2e.spec.ts:91-364`); el paso 10 no tocó `frontend/e2e/` (no figura en sus archivos, bitácora paso 10). La suite completa pasó 118/118 con `--workers=1`. `tests-front.md` final queda para el cierre (observación conocida). |
| 7 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | `pruebas-frontend.md:157-161` titula "Sprint 3 — 16 tests, en verde" (mismo formato que Sprint 1 y 2, L135 y L144) y lo que describe coincide con los 16 títulos del spec; ya no menciona "un solo PDF" ni "aviso por archivo que falla". README de la feature, fila "Subida" (`README.md:19`), describe el aviso nuevo. `git diff HEAD -- docs/` sigue sin tocar `docs/dominio/`, `docs/decisiones/` ni `docs/api-contract/`. |
| 8 | Alcance: nada fuera de la HU ni del backend; sin dependencias ni configuración nuevas sin decisión | ✅ | El paso 10 tocó solo los archivos que preveía (`progreso-front.md:34`). Nada en `backend/`. El `PORT = 5181` sigue anotado en "Pendientes" (observación conocida). |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

## Hallazgos por severidad

**Alta / Media:** ninguno.

**Baja:** ninguno que bloquee.

**Observaciones (no bloquean)**
- El "‹ Solicitudes" de la cabecera no se deshabilita mientras se registra, a diferencia de "Cancelar" (`QuotationRequestForm.tsx:234`, `disabled={submitting}`; `NewQuotationRequestPage.tsx:67` sin `disabled`). Con datos cargados, durante el `POST` se puede abrir "Cancelar solicitud" y "Descartar"; la solicitud igual queda registrada y el `onSuccess` muestra el aviso con el número y sube los archivos. La ventana es corta y no rompe nada, pero se podría pasar `submitting` a la cabecera para que se comporte igual que "Cancelar".
- El prefijo «nombre»: de `uploadErrorMessage` (`errorMessages.ts:52`) es un formato propio, no sale del prototipo ni del contrato. Es razonable y el README lo describe, pero no está en la sección "Textos propios" (`README.md:23-25`).
- Las observaciones conocidas siguen igual y no se cuentan: puerto 5181, subruta `nueva`, revisión sin "Número" ni usuario del EC (DOC-24, D-66), `tests-front.md` pendiente del cierre y el foco con `REQUESTER_INACTIVE`.

**Veredicto:** lista para cerrar
