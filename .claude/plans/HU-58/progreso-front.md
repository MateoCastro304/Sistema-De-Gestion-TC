# Progreso del front — HU-58 Fix de fábricas: código, condición de pago, baja y reactivación (CU-58 a CU-61)

Estado: cerrada
Plan aprobado: sí (2026-12-09)
Rama: feature/DTC-248-factory-code-frontend
HU: `docs/dominio/historias-de-usuario/sprint3/fix-fabricas-codigo-condicion-de-pago-y-baja.md` (Jira: DTC-242, subtarea front DTC-248; el fix no tiene historia propia en Jira). Base Sprint 1: `docs/dominio/historias-de-usuario/sprint1/hu-58-registrar-fabrica.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md` (§3.9 Fábricas, §3.10 Encargados)
Feature: `frontend/src/features/catalogs/customers/` · E2E: `frontend/e2e/catalogs/customers/` · `@sprint3`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests E2E (frontend/e2e/) quedan reservados al autor-e2e (hook guardia, G13).
  - escenarios.md es el mismo que usa la HU de backend: si ya existe, se reutiliza.
-->

## Pasos

Mocks → tests → pantalla. Rutas relativas a `frontend/src/features/catalogs/customers/` salvo que digan otra cosa.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Mocks al día con el contrato §3.9/§3.10: semilla nueva, `code`/`details` del contrato, `search`/`includeInactive`, `DELETE` de fábrica y encargado, reactivación (200), bloqueo por cotizaciones, lectura del EC | `api/customers.db.ts`, `api/customers.mocks.ts`, `src/app/mocks/handlers.ts`, `src/domain/roles.ts` (`API_READ_ROLES`), `src/features/catalogs/categories/api/categories.mocks.ts` (lee la tabla de fábricas) | `verificar.mjs --front --rapido` | ✅ | 2026-12-09 |
| 2 | Tests E2E (los escribe el autor-e2e; se muestran y fallan en rojo por la razón correcta) | `frontend/e2e/catalogs/customers/factories.e2e.spec.ts`, `customers.e2e.spec.ts` | `verificar.mjs --front --rapido --e2e e2e/catalogs/customers` (rojo esperado) | ✅ | 2026-12-09 |
| 3 | API: tipos (`code`, `cuit`/`paymentTerms` nulos, `active`, `activeManagerCount`, resumen `factory` del encargado), `customers.api.ts` (parámetros nuevos, `DELETE`, `getFactory`, reactivación), keys y queries; `blockingQuotations` con `validateStatus` en la baja | `types/**`, `api/customers.api.ts`, `api/customers.keys.ts`, `api/customers.queries.ts` | `verificar.mjs --front --rapido` | ✅ | 2026-12-09 |
| 4 | Componentes: schema y formulario (Código, CUIT opcional, Condición de pago), tabla (Código, "Dada de baja", encargados activos), ventana "Dar de baja fábrica", errores por `code` | `schemas/factory.schema.ts`, `components/FactoryForm.tsx`, `components/FactoriesTable.tsx`, `components/DeactivateFactoryModal.tsx` (nuevo), `components/CustomersTable.tsx`, `utils/errorMessages.ts` | `verificar.mjs --front --rapido` | ✅ | 2026-12-09 |
| 5 | Pantallas: listado (búsqueda y filtros en el servidor, "Incluir dadas de baja", "N fábricas activas"), alta (toast y reactivación), detalle (activa / dada de baja, encargados con "Incluir dados de baja"), encargados (buscador, detalle de encargado de fábrica dada de baja, selector solo activas) | `pages/FactoriesPage.tsx`, `pages/NewFactoryPage.tsx`, `pages/FactoryDetailPage.tsx`, `pages/CustomersPage.tsx`, `pages/CustomerDetailPage.tsx`, `components/CustomerForm.tsx`, `components/FactoryFormModal.tsx` | `verificar.mjs --front --rapido --e2e e2e/catalogs/customers` (verde) | ✅ | 2026-12-09 |
| 6 | Verificación completa | — | `verificar.mjs --front` | ✅ | 2026-12-09 |
| 7 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/frontend-estructura.md`, `frontend-mocks.md`, `docs/testing/pruebas-frontend.md` | relectura contra el código | ✅ | 2026-12-09 |
| 8 | Revisión independiente | `revision-front.md` | veredicto del revisor-front | ✅ requiere cambios | 2026-12-09 |
| 8.1 | Corrección de la revisión: la casilla con rótulo pasa a una clase de `styles.css` (sin estilo en línea) | `styles/styles.css`, `pages/FactoriesPage.tsx`, `pages/FactoryDetailPage.tsx` | `verificar --front` completo + revisor-front de nuevo | ✅ | 2026-12-09 |
| 9 | Cierre: `tests-front.md` y `progreso-front.md` finales, resumen | `.claude/plans/HU-58/**` | — | ✅ | 2026-12-09 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-09 — Alcance: "hagamos el fix completo" (fábricas y encargados al contrato del Sprint 3; "+ Nuevo cliente" queda fuera porque es de HU-13, sin mergear).
- 2026-12-09 — Plan aprobado con las 5 propuestas: (1) toast de reactivación "Fábrica reactivada junto con sus N encargados." / "Fábrica reactivada."; (2) campo opcional "Motivo de la baja" (hasta 255) en la ventana de baja; (3) sin "Reactivar" encargados (manda el contrato, D-69); (4) `ApiError` conserva el cuerpo (`body`) para `blockingQuotations`; (5) mensaje del CUIT del contrato: "El formato debe ser XX-XXXXXXXX-X".
- 2026-12-09 — Corte del paso 1: la propuesta 4 pasa a `validateStatus` en `deactivateFactory` (regla de `rules/frontend.md`; no se toca `shared/`). La lectura del EC se hace ya ("dale"): `API_READ_ROLES` en `domain/roles.ts` (constante aparte de `MODULE_ROLES` para no crear módulos sin pantalla en `panels.ts`) y guardas de `GET` en `handlers.ts`.

- 2026-12-09 — Corte del paso 2 ("dale"): (1) la casilla de encargados del detalle dice "Incluir eliminados" (prototipo); (2) al crear una fábrica se abre el detalle con el toast, sin abrir solo "Agregar encargado" (prototipo); (3) después de dar de baja se queda en el detalle (prototipo); (4) el listado de encargados no suma "Incluir eliminados" (ningún escenario de la HU lo pide).

## Pendientes

- (ninguno)

## Bitácora

- 2026-12-09 — Arranque. `escenarios.md` reutilizado (backend, 130 escenarios). El front está en el contrato del Sprint 1: se pregunta el alcance antes de planificar.
- 2026-12-09 — Paso 1 hecho: semilla nueva (EDASA, OxyCAM, Agro Pampa, Tornería Del Valle dada de baja), handlers con la forma, los code y los mensajes del backend, DELETE de fábrica y encargado, reactivación y bloqueo por cotizaciones. Lectura del EC sin hacer (requiere MODULE_ROLES): se consulta en el corte. verificar --front --rapido en verde.
- 2026-12-09 — Paso 1 ampliado: lectura del EC (`API_READ_ROLES`, guardas de `GET`). verificar --front --rapido en verde.
- 2026-12-09 — Paso 2 hecho: el autor-e2e reescribió factories.e2e.spec.ts (19 tests, @sprint3) y actualizó customers.e2e.spec.ts (7: 4 @sprint3 y 3 @sprint1 conservados). verificar --front --rapido --e2e e2e/catalogs/customers: lint y build en verde; E2E 2/26 (24 en rojo por la razón correcta: faltan campos, textos y acciones nuevas, y las pantallas leen la forma vieja).
- 2026-12-09 — Paso 3 hecho: tipos al contrato del Sprint 3, customers.api.ts (search/includeInactive, getFactory, DELETE, alta 200/201, baja con validateStatus), keys y queries (useFactories paginado, useActiveFactories, useFactory). ESLint de api/ y types/ en verde; verificar --rapido en rojo solo por los archivos de los pasos 4 y 5, que todavía usan la forma vieja (tsc: 31 errores en 9 archivos, ninguno del paso 3).
- 2026-12-09 — Paso 4 hecho: schema (código, CUIT opcional con el mensaje del contrato, condición de pago), FactoryForm (Código en mayúsculas o bloqueado con "No se puede modificar", errores de la API en su campo), FactoriesTable (Código, "Dada de baja", activeManagerCount), DeactivateFactoryModal (nuevo), CustomersTable (fábrica del resumen), errorMessages por code. ESLint de schemas/, utils/ y de los componentes del paso en verde; tsc: 26 errores, todos en archivos del paso 5. Comparación visual con el prototipo: queda para el corte del paso 5 (las pantallas todavía no compilan).
- 2026-12-09 — Paso 5 hecho: FactoriesPage (búsqueda, rubro e "Incluir dadas de baja" en el servidor; encabezado con las activas), NewFactoryPage (toast de creada o reactivada, errores en su campo, ya no abre "Agregar encargado"), FactoryDetailPage (useFactory, Código, aviso y sin acciones si está dada de baja, "Incluir eliminados", DeactivateFactoryModal), CustomersPage (search del contrato), CustomerDetailPage (aviso de encargado inactivo, sin acciones), CustomerForm (fábricas activas), FactoryFormModal (FactoryCreation). El test de obligatorios chocaba con "Elegí el rubro" (selector y error, los dos del prototipo): el autor-e2e lo acotó a toHaveCount(2). reactivatedMessage quedó en utils/errorMessages.ts para no sumar un archivo. verificar --front --rapido --e2e e2e/catalogs/customers: lint ✅, build ✅, E2E 26/26 ✅. Capturas comparadas con el prototipo. Fuera de la HU: .form-actions (styles.css:1082) pisa a .form-actions--mobile (704) y los botones del pie se ven también en escritorio.
- 2026-12-09 — Paso 6 hecho: verificar --front completo en verde (lint ✅, build ✅, E2E 223/223 ✅, sin regresiones en otras features).
- 2026-12-09 — Decisión del desarrollador: sumar la regla de CSS que separa el aviso y el campo en la ventana de baja (styles/styles.css, acotada a `.modal__body .form-notice + .form-field` y a la inversa, para no tocar las ventanas de cotizaciones). Captura comparada.
- 2026-12-09 — Paso 7 hecho: frontend-estructura.md (API_READ_ROLES), frontend-mocks.md (mensajes por code, opcionales en null, rolesFor, sección de fábricas y encargados del Sprint 3 con la semilla; se sacaron de "Endpoints del Sprint 1"), pruebas-frontend.md (árbol, Sprint 1 21→13, filas del Sprint 3: fábricas 19 y encargados 4). verificar --front --rapido --e2e e2e/catalogs/customers en verde (26/26).
- 2026-12-09 — Paso 8 hecho: revisor-front → requiere cambios (punto 2: `<label style>` en FactoriesPage y FactoryDetailPage, contra rules/frontend.md "Estilos"). Observación sin ❌: la fila 120 de tests-front.md cita la lista del detalle y el test de la cascada no la revisa. Se propone el paso 8.1.
- 2026-12-09 — Paso 8.1 hecho: clase `.check-label` en styles.css (las dos casillas ya no tienen estilo en línea; Empleados y Usuarios no se tocan), fila 120 de tests-front.md corregida. verificar --front completo en verde (223/223). Documentos: ninguno cambia (una clase de CSS no es API de shared/). revisor-front, segunda vuelta: lista para cerrar.
- 2026-12-09 — Paso 9 hecho: tests-front.md con estado final y conteo real (26 E2E en verde: F 19 · C 7; 41 ya cubiertos; 69 sin test, con motivo). HU cerrada. Sin commit ni push.
