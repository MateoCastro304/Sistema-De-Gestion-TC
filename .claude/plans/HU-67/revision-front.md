# Revisión del front — HU-67 Consultar Solicitudes de Cotización

Escrito por: revisor-front · 2026-12-20 (segunda vuelta y tercera: 2026-12-21)
Archivos revisados: `frontend/e2e/requests/quotation-requests/quotation-requests.e2e.spec.ts`,
`frontend/src/app/router/index.tsx`, `frontend/src/features/requests/` (`README.md`, `index.ts`,
`api/quotation-requests.api.ts`, `api/quotation-requests.mocks.ts`, `api/quotation-requests.queries.ts`,
`api/requests.db.ts`, `api/requests.mocks.ts`, `components/QuotationRequestsTable.tsx`, `components/Request*.tsx` (8 nuevos),
`pages/QuotationRequestDetailPage.tsx`, `pages/QuotationRequestsPage.tsx`, `types/quotation-request.ts`, `types/request.ts`,
`utils/paths.ts`, `utils/requestDetail.ts`), `frontend/src/styles/styles.css`, `docs/arquitectura/frontend-estructura.md`,
`docs/arquitectura/frontend-mocks.md`, `docs/testing/pruebas-frontend.md`

Segunda vuelta: `quotation-requests.e2e.spec.ts:717,780,798` y `frontend-estructura.md:70`. Tercera vuelta:
semilla COT-98 y COT-99 (`requests.db.ts:8-9,257-265`), `frontend-mocks.md:279-284` y el test de paginación
(`quotation-requests.e2e.spec.ts:376-393,507-533`).

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Estructura: `index.ts` entre features, `app/providers`, imports `@/`, nombres, ruta/menú/panel | ✅ | La página se exporta en `features/requests/index.ts:5` y el router la toma de ahí (`app/router/index.tsx:31,140`); de `app/` solo `app/providers/*` (`QuotationRequestDetailPage.tsx:6-7`); `files` por su `index.ts` (`RequestDocumentation.tsx:2-3`); nombres según `frontend-estructura.md` §3. La ruta `/solicitudes/:id` cuelga del módulo ya protegido; sin ítem de menú ni tarjeta nuevos, como corresponde a un detalle |
| 2 | `rules/frontend.md`: `shared/`, `http`, `ApiError`, `canAccess()`/`MODULE_ROLES`, estilos, accesibilidad, castellano | ✅ | `Button`, `CheckBox`, `Table` (`rowHref`), `Badge`, `ValueOrDash`, `EmptyState` de `shared/`; sin `axios`; el 404 se decide con `isApiError(error) && error.isNotFound` (`QuotationRequestDetailPage.tsx:46`); roles con `canAccess()` (`QuotationRequestDetailPage.tsx:32,82,95`, `QuotationRequestsPage.tsx:30-31`); estilos nuevos en `styles.css`; casilla dentro de su `<label>` (`QuotationRequestsPage.tsx:142-145`); textos en castellano. "Modificar" deshabilitado contra `rules/frontend.md:24-25` está registrado como decisión (`progreso-front.md:48-49`) y el contrato lo lista (`API_CONTRACT_SPRINT_4.md:3879`) |
| 3 | Contrato: endpoints, campos, parámetros, errores tratados, nada fuera del alcance (§8) | ✅ | `assigneeId` y `limit=1` para "tengo asignadas" (`quotation-requests.queries.ts:58-67`, contrato `:3776-3782`); encabezado con `limit=1` sin filtros (`QuotationRequestsPage.tsx:54`, contrato `:3775`); tipos con `dismissal.at`, `expiredOffersWarning`, `history` (`types/request.ts:89-125`, contrato `:3487-3489,3524-3557`); 404 e id inválido tratados (`QuotationRequestDetailPage.tsx:44-60`); 403 por el guard. Acciones según `:3877-3881`; "Ver encargado" solo ERP (D-121); aviso de ofertas vencidas solo EC (`:3546-3548`, decisión 6) |
| 4 | Mocks: responden como el contrato, helpers de `shared/mocks/`, `authorize`, registrados, no exportados | ✅ | Orden `requestDate` desc y `number` desc (`quotation-requests.mocks.ts:136-138`); `assigneeId` validado con `validationError` y combinado con `search` (`:141-149,262-283`); `paginate`, `readPageOrError`, `readPathId`, `apiError`, `authorize(request, MODULE_ROLES.quotationRequests)` (`requests.mocks.ts:160-168`); `expiredOffersWarning` (`requests.mocks.ts:57-67`); `history` con la forma del ejemplo del contrato (`requests.mocks.ts:74-132` contra `API_CONTRACT_SPRINT_4.md:3928-3935`). COT-98 y COT-99 usan el mismo constructor `request(...)` y los encargados y fábricas ya existentes (`requests.db.ts:260-265`). Ya registrados en `app/mocks/handlers.ts`; el `index.ts` no exporta mocks |
| 5 | Prototipo: títulos, rótulos, botones, mensajes y avisos (salvo §8 o decisión registrada) | ✅ | Coinciden con el prototipo V4.0: aviso de ofertas vencidas (`requestDetail.ts:100`), Concretada (`:97`), total de adjuntos (`:68-69`), sin cotizaciones (`RequestQuotations.tsx:65-66`), "+ Nueva cotización"/"Cotizar" (`RequestQuotations.tsx:56`, `RequestActions.tsx:42`), "Sólo las asignadas a mí" y sus vacíos con "Ver todas" (`QuotationRequestsPage.tsx:80-97,144`), "Ver encargado", "Sin CUIT", "Sin condición registrada" (`RequestCustomer.tsx:45,49,53`), "A futuro" (`RequestActions.tsx:30-32`). El grupo "PDF de la solicitud" lo pide el contrato (`:3859-3861`) |
| 6 | Escenarios y tests: cada escenario en `tests-front.md`, ninguno borrado ni reescrito, `rules/frontend-tests.md`, ningún test debilitado | ✅ | Corregido en la segunda vuelta: precio contra `/\$\s*218\.262,00/` (`quotation-requests.e2e.spec.ts:717,798`) e id inválido con `` `${ROUTES.requests}/abc` `` (`:780`). Corregido en la tercera: el test del esc. 14 (`:507-533`) ahora distingue el listado filtrado del que no lo está. "COT-1" deja 21 de 23; espera "Mostrando 1–20 de 21" antes del clic (`:513`), así el clic ya no compite con el retardo de 300 ms del buscador, que era la causa de la intermitencia. Después verifica que la página 2 tiene solo COT-103, sin COT-99 ni COT-98 (`:519-523`), que es lo que mostraría sin filtro. El texto del pie es el de `Pagination` (`shared/components/ui/Pagination.tsx:44,64`). Los demás tests que nombran la semilla siguen valiendo: "Martín" con el filtro de asignadas (`:580-588`) excluye a COT-98/99, que son de dcastro, y los conteos de "Valeria" y "Tecnovial" (`:464,473`) no las incluyen |
| 7 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | README de la feature, `frontend-estructura.md` (`:70` ya sin el fragmento viejo; `requests` solo en `:72`), `frontend-mocks.md` (semilla de HU-67 con COT-98 y COT-99, `:279-284`) y `pruebas-frontend.md` al día y sin bitácora. `git diff HEAD -- docs/` no toca `docs/dominio/`, `docs/decisiones/` ni `docs/api-contract/` |
| 8 | Alcance: nada fuera de la HU ni del backend; sin dependencias ni configuración nuevas sin decisión | ✅ | Todos los archivos tocados están en el plan (`progreso-front.md:26-33`, `styles.css` aprobado en `:71`); la semilla nueva fue aprobada por la desarrolladora en esta vuelta; sin cambios en `backend/`, `package.json` ni configuración |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

Observación (no es un ❌): `requestsDb` también la leen los mocks de `quotations`, `parts` y `files`
(`quotations.db.ts`, `quotations.mocks.ts`, `parts.db.ts`, `files.db.ts`). La verificación completa
(`verificar.mjs --front`, paso 6) es anterior a COT-98 y COT-99, y esta vuelta solo corrió
`e2e/requests/quotation-requests`. Conviene repetir la verificación completa antes del cierre. Además, la nota de
paginación de `tests-front.md:95` todavía habla de 21 solicitudes; se actualiza en el paso de cierre.

**Veredicto:** lista para cerrar
