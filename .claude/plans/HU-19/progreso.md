# Progreso — HU-19 Consultar Órdenes de Trabajo

Estado: esperando-usuario: dependencias (HU-14.2, HU-23, HU-29) y aprobación del paso 10
Plan aprobado: sí (2026-12-19)
Rama: feature/DTC-7-consult-work-orders-backend
HU: `docs/dominio/historias-de-usuario/sprint4/hu-19-consultar-ordenes-de-trabajo.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests de integración quedan reservados al autor-tests (hook guardia, G10).
-->

## Pasos

Plan por capa. Se quitan los pasos que no aplican; nunca se juntan dos en uno.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Dominio de `work-orders` + specs (sin número de OT ni el caso D-8) | `work-orders/core/domain/**` | `verificar.mjs --rapido` | ✅ | 2026-12-19 |
| 2 | Lectura desde `quoting` (piezas individuales y filtro, alternativa A) + specs | `quoting/core/**`, `quoting/infrastructure/persistence/**`, `quoting.module.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-19 |
| 3 | Puertos, casos de uso y adaptador ACL de `work-orders` + specs | `work-orders/core/**`, `persistence/in-memory/**`, `acl/**` | `verificar.mjs --rapido` | ✅ | 2026-12-20 |
| 4 | Permiso `work-order:read` (migración) y estados en el seed; la crea y aplica el desarrollador | `prisma/seed/minimal.sql`, migración nueva | migraciones al día (`init.mjs`) | ✅ | 2026-12-20 |
| 5 | Persistencia: repositorio Prisma + mapper | `work-orders/infrastructure/persistence/prisma/**` | `verificar.mjs --rapido` | ✅ | 2026-12-19 |
| 5b | D-8a: congelar `delayDays`, reloj compartido, mapper y pruebas de entidad, detalle y escenario 34 | `work-orders/core/**`, `work-orders/infrastructure/persistence/**`, `shared/clock/**`, relojes falsos, `backend/test/**` (autor-tests) | `verificar.mjs --rapido` e integración del repositorio | ✅ | 2026-12-21 |
| 6 | HTTP y módulo (necesita el paso 5b) | `work-orders/infrastructure/**`, `app.module.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-21 |
| 7 | Tests de integración (los escribe el autor-tests; se muestran) | `backend/test/**` | `verificar.mjs --rapido` (compilan) | ✅ | 2026-12-21 |
| 8 | Verificación completa | — | `verificar.mjs` | ✅ | |
| 9 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md` | relectura contra el código | ✅ | |
| 10 | Revisión independiente | `revision.md` | veredicto del revisor-hu | 🔄 | |
| 11 | Cierre (en espera de dependencias: HU-14.2, HU-23 y HU-29; ver "Dependencias y trabajo pendiente") | `.claude/plans/HU-19/**` | — | ⏳ en espera | |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Cotejo con Jira (DTC-7) — 2026-12-19

Fuente del lado Jira: la descripción que pegó el desarrollador (el conector no accede al sitio del proyecto).

### HU contra Jira

Historia (Como / Quiero / Para) y los 12 escenarios **coinciden**; solo cambia el formato. **Sin cotejar:**
título y sprint de la tarea, que no vinieron en el texto.

### Jira / HU contra el contrato de sprint 4

Hay diferencias de alcance en los esc. 8, 10 y 11, pendientes de definición (ver `escenarios-back.md`). Coinciden en: exclusión por defecto de `INVOICED` y `CANCELLED` (esc. 1
y 3), columnas del listado (1), filtro por estado y combinación (2, 5), búsqueda parcial sin distinguir
mayúsculas (4), mensaje sin resultados (6), orden invertible (7), la demora no cambia el estado (8), los
cuatro indicadores (9), sin datos económicos (11) y acceso `JT` / `ERP` (12).

Lo que el contrato agrega o precisa y Jira no dice:

| # | Esc. | Contrato |
| --- | --- | --- |
| 1 | 4 | La búsqueda tampoco distingue acentos; `search` hasta 120 caracteres |
| 2 | 7 | A igual alta, se ordena por número |
| 3 | 1 | Paginación (`page`, `limit` 20, máximo 100) |
| 4 | 1 | El recurso suma fábrica, encargado, pieza, `createdAt`, `delayedAt` |
| 5 | 8 | La demora aplica a cuatro estados abiertos (RN38), no solo a En construcción |
| 6 | 9 | Filtro `delayed` (D-125); Jira solo nombra estado y descripción |
| 7 | 9 | `summary` se calcula sobre todas las OT, sin aplicar filtros |
| 8 | 10 | El detalle trae plan cotizado, archivos e historial (D-115, D-123); no devuelve una lista de acciones, y las acciones son del Sprint 5 ("A futuro") |
| 9 | 11 | La OT no tiene campos económicos para ningún rol (D-115) |

Sin especificar, o abierto:

- Resuelto (2026-12-20): `MATERIAL_ORDERED` cuenta en el indicador general `summary.delayed`, por ser uno de los
  cuatro estados abiertos. No tiene un contador individual propio.
- Resuelto (2026-12-20, D-8a): con `delayed_at`, los estados abiertos calculan `delayDays` hasta la fecha del
  día; `FINISHED`, `DELIVERED` e `INVOICED` conservan los días al entrar en `FINISHED`; `CANCELLED`, si no pasó
  por `FINISHED`, congela el cálculo en la fecha de cancelación. **Sin implementar** (paso 5b). El contrato
  §3.17 dice "hasta la fecha del día": pendiente de aclaración normativa.
- Resuelto (PO, 2026-12-20): número de OT con formato `OT-0031`, derivado de `work_order.id`, con mínimo cuatro
  dígitos y permitiendo saltos. El contrato todavía lista P-15 como abierto.
- La marca `delayed` la pone el control diario (CU-29, DTC-15), que es otra tarea.

Diferencias ya registradas contra `docs/dominio/` (no contra Jira): `07-matriz-rbac.md` y la matriz de
permisos dan CU-19 solo al `JT` (DOC-41, D-114); `07-matriz-rbac.md` §2.2 deja ver al `JT` algunos precios,
contra el escenario 11 (D-115).

## Decisiones del desarrollador

- 2026-12-19 — El título de DTC-7 es "Consultar órdenes de trabajo". Cotejo aceptado.
- 2026-12-19 — El contrato de sprint 4 se toma como referencia; la asignación de DTC-7 al sprint 4 **no quedó
  verificada en Jira**.
- 2026-12-19 — Aprobada la especificación. La historia y los 12 escenarios de Jira son el requerimiento
  original; el contrato identifica las reglas adicionales de la entrega. Las diferencias (esc. 8, 10, 11 y
  DOC-41) se documentan y **no se resuelven**. P-15, DTC-15 y los demás puntos abiertos siguen pendientes.
- 2026-12-19 — Sin cambios en contratos, ADR ni documentación normativa, y sin código ni implementación hasta
  que el desarrollador revise la especificación y la autorice.
- 2026-12-19 — Especificación aprobada como base, con dos aclaraciones (esc. 9 y 43). Aprobada **solo la
  elaboración del plan técnico**: no autoriza implementación, cierre ni merge; sin `make dev-up`,
  migraciones ni base. Las decisiones pendientes se presentan con alternativas, sin elegir.

- 2026-12-19 — Criterios base para el plan (no autorizan implementar): D1 cuatro estados abiertos; D2 sin
  acciones en la API; D3 sin datos económicos; D4 `JT` y `ERP` (DOC-41 registrado); D5 archivos fuera,
  en DTC-245; D6 demora al correr el control; D7 `MATERIAL_ORDERED` fuera hasta aclaración; D10 `quoting`
  responsable de sus ítems y componentes; D12 diseñar `work-order:read` sin ejecutar ni tocar el seed.
- 2026-12-19 — Siguen pendientes D8, D9 (P-15) y lo que se consulte al Product Owner. D11 sin confirmar:
  pedido el registro de la decisión del 17/12.

- 2026-12-19 — D11: `quoting` consulta sus ítems y filtra por descripción; implementación sin cerrar (comparar
  alternativas). D10: esperar HU-14.2 para los componentes; solo piezas individuales, sin fijar estructura de
  conjuntos. D12: `work-order:read` y los ocho estados en `minimal.sql`, **solo en el diseño**. D8 y D9
  quedan para el Product Owner, sin valores provisorios. Implementación no autorizada.

- 2026-12-19 — **Plan aprobado como plan de trabajo. Implementación y ejecución de pasos NO autorizadas.**
  D11: alternativa A (`quoting` devuelve los ítems que coinciden; `work-orders` filtra, ordena y pagina),
  por simplicidad y sin evidencia de volumen para B. Alcance: OT de piezas individuales, `JT` y `ERP`, sin
  datos económicos ni `/files`; conjuntos diferidos a HU-14.2. D8 y D9 pendientes del PO. La HU no se cierra
  completa sin conjuntos, salvo aceptación expresa de una entrega parcial por el PO. No lanzar el
  autor-tests ni tocar código hasta la autorización.

- 2026-12-19 — Autorizado **solo el paso 1** (dominio y tests unitarios), sin `make dev-up`, sin pasar al paso 2
  y sin tocar contratos, ADR, normativa, Prisma, seeds ni migraciones.

- 2026-12-19 — Autorizado **solo el paso 2** (lectura en `quoting`, alternativa A), sin conectar con `work-orders`,
  sin componentes de conjuntos y sin tocar contratos, ADR, normativa, Prisma, seeds, migraciones ni base.

- 2026-12-19 — Propuesta del paso 3 revisada; **implementación no autorizada**. Aprobados los dos métodos
  estáticos en `work-order-status.vo.ts` (con tests y sin cambiar la entidad), a aplicar cuando se autorice
  código. `MATERIAL_ORDERED` en "Demorados": pendiente del PO. Desempate por `id` **no aprobado**: investigar
  de dónde sale el número.

## Pendientes

Puntos registrados (los criterios base y lo que sigue pendiente están en `plan.md`, §2 y §9; citas en
`escenarios.md`):

1. Resuelto (PO, 2026-12-20): las acciones del esc. 10 están fuera de HU-19 y previstas para el Sprint 5.
2. Resuelto: se marcan los cuatro estados abiertos (RN38, HU-29 esc. 3).
3. Esc. 11: ausencia de datos económicos (solo `JT` o todos los roles).
4. DOC-41: matrices de permisos con CU-19 solo para el `JT`.
5. Resuelto (PO, 2026-12-20): `OT-` + `work_order.id`, mínimo cuatro dígitos, con huecos permitidos.
6. DTC-15: control diario que pone la marca; su programación depende de un ADR (ADR-025 en "Propuesta").
7. Resuelto (2026-12-20): `MATERIAL_ORDERED` cuenta en "Demorados" y no tiene contador propio.
8. D-8 (`plan.md` §2 y §11):
   - **D-8a, resuelta (2026-12-20), sin implementar (paso 5b):** se congela al entrar en `FINISHED`, o al cancelar desde
     un estado abierto; `DELIVERED` e `INVOICED` conservan el de `FINISHED`. `delayDays()` todavía devuelve
     `null` en los cuatro estados no abiertos.
   - **Aclaración normativa pendiente:** el contrato §3.17 dice "hasta la fecha del día".
   - **D-8b, resuelta (2026-12-20):** HU-19 calcula `delayDays` al consultar, sin persistirlo; HU-29 registra
     `delayed_at`.
9. Sprint de DTC-7 sin verificar en Jira.
10. Momento en que una OT se ve demorada: al visualizarla (HU) o cuando corre el control (contrato).
11. Contrato §3.17: el ejemplo dice "martes 23/12/2026" y es miércoles.
12. Sin `message` definido para los errores de validación de los parámetros de consulta.
13. `/files`: para un rol sin acceso el contrato dice `404` y también lista `403`; no dice si el acceso del
    `JT` depende del estado de la OT.

14. Rendimiento: con D11-A la lista de ids crece con el historial; reevaluar B si las mediciones lo
    justifican.

15. Resuelto (2026-12-20): ver el punto 7 y `plan.md` §13.1.
16. Desempate por número (esc. 37): **confirmado** `work_order.id` (BD4-08 y PO).

17. **Dependencias pendientes (inspección de ramas, 2026-12-21, tras `git fetch`).** Ninguna tiene backend disponible:
    - HU-14.2 (DTC-230): solo frontend en `develop`. `quoting` solo escribe `SINGLE_PART`; el detalle de una OT de conjunto o
      reparación sigue sin hacerse (`UnsupportedItemType`).
    - HU-23 (DTC-10): solo frontend. No hay quien cree OT desde la aplicación.
    - HU-29 (DTC-15): sin rama ni código. Nadie escribe `delayed_at`.
    - DTC-245: solo frontend. El backend de `files` no tiene controllers; los cuatro `GET /files/{fileId}…` no existen.
    Detalle en la bitácora (inspección) y en "Dependencias y trabajo pendiente".

Entorno: levantar `make dev-up` antes del primer paso que verifica.

## Dependencias y trabajo pendiente

**HU-19 queda abierta.** Todo lo hecho está preparado y sin mergear; se completa y se cierra de forma integral cuando estén
disponibles las historias de las que depende. No hay entrega parcial como estado final (criterio cambiado por decisión del
usuario, 2026-12-21).

**Preparado y verificado (conservado):** consulta de OT de piezas individuales (`SINGLE_PART`): `GET /work-orders` y
`GET /work-orders/{workOrderId}`, con `work-order:read` para `JT` y `ERP`, sin datos económicos y con los días de atraso congelados
(D-8a). Resultados en la bitácora (pasos 1 a 10).

**Qué falta, por historia, y qué habrá que integrar:**

| Historia | Qué falta | Qué integrar en HU-19 cuando esté |
| --- | --- | --- |
| HU-14.2 (DTC-230) | El backend: `quoting` solo escribe `SINGLE_PART` y no lee componentes; el detalle de una OT de `ASSEMBLY` o `REPAIR` hoy da `UnsupportedItemType` (`get-work-order-item-data.use-case.ts:49`) | Leer el árbol de componentes por el lector de `quoting` (`WorkOrderItemReader`); sacar esa restricción; `componentCount` real; `componentPath` en `plannedSteps` y `documents`; el orden "primero el ítem, después cada componente"; escenarios y pruebas de conjuntos y reparaciones (D-10) |
| HU-23 (DTC-10) | El backend: nadie crea OT desde la aplicación (hay solo modelo y contrato) | La dependencia inversa `quoting` → `work-orders` (DA-01 y DA-02: ciclo entre módulos y `fronteras.mjs`); comprobar con una OT real (no de factory) su estado inicial, la entrega pactada congelada (RN38), el historial y el `code`; repetir las pruebas de integración de la consulta contra OT creadas por la orden de compra |
| HU-29 (DTC-15) | El backend: nadie escribe `delayed_at`; sin código ni rama (el patrón del scheduler está en `develop` con HU-22; ADR-025 en "Propuesta") | Que la marca real se refleje en el listado, el detalle y `summary.delayed`; confirmar que usa el mismo conjunto de estados abiertos que `WorkOrderStatus`; resolver el pendiente 10 (cuándo se ve demorada una OT) y la aclaración normativa de `delayDays` (pendiente 8); verificar zona horaria y reloj |

**Al integrar `develop`** (ya trae el frontend de HU-19, que consume nuestras claves, y el backend de HU-22): los conflictos
anticipados con `git merge-tree` son `.claude/plans/HU-19/escenarios.md` (add/add con el del frontend), `backend/test/README.md` y
`docs/arquitectura/backend.md`. Después, volver a correr `verificar.mjs` completo y la integración de `work-orders`.

**Fuera de HU-19:** DTC-245 (`/files`: los cuatro `GET /files/{fileId}…`). No se mezcla ni se implementa acá.

**Pendiente de la aprobación del desarrollador:** el paso 10 (revisión independiente). Sin aprobar.

**Para retomar:** cuando HU-14.2, HU-23 y HU-29 estén en `develop`, integrar `develop`, hacer el trabajo de la tabla, repetir los pasos
de pruebas, verificación completa, documentación y revisión que correspondan, y recién entonces cerrar el paso 11.

## Bitácora

- 2026-12-19 — Arranque: HU y contrato resueltos, rama verificada.
- 2026-12-19 — Cotejo con Jira pendiente: el conector solo accede a `vittoclub.atlassian.net` y DTC-7 no existe ahí.
- 2026-12-19 — El desarrollador pegó la descripción de DTC-7. Cotejo: historia y 12 escenarios coinciden; título y sprint sin cotejar. Frenado antes de la especificación.
- 2026-12-19 — Título confirmado y especificación aprobada. `escenarios-back.md` escrito por analista-spec: 46
  escenarios (HU 12, RN 3, permisos 5, contrato 26) y 12 dudas. Sin cambios en código ni en `docs/`. Frenado
  para revisión.
- 2026-12-19 — Aclaraciones de los esc. 9 y 43 incorporadas por analista-spec. Plan técnico escrito
  (`plan.md`, `tests.md`) tras inspeccionar el código. Sin cambios en código. Pendiente de aprobación.
- 2026-12-19 — Plan consolidado: criterios base, registro de D11 (ADR-014:107, en estado "Propuesta"; filtrado sin
  decidir), diseño del permiso y qué se prueba sin HU-23, HU-14.2 y DTC-15. Pendiente de aprobación.
- 2026-12-19 — Plan actualizado con D8 a D12: comparación de alternativas de filtrado y paginado (quedan A y B),
  conjuntos diferidos a HU-14.2 y paso 6 bloqueado por D8 y D9. Pendiente de aprobación.
- 2026-12-19 — Plan aprobado (D11: A). Esperando autorización de implementación.
- 2026-12-19 — Paso 1 escrito. En esta máquina: 11/11 tests del dominio, 1502/1502 unitarios ejecutados, lint,
  formato y fronteras en verde; 5 suites y tsc fallan por `@nestjs/schedule` y `@aws-sdk/*` sin instalar.
  Falta `verificar.mjs --rapido` (contenedor). El paso queda 🔄 hasta entonces.
- 2026-12-19 — Logs de `torneria-backend` (solo lectura): se reinicia porque su `node_modules` no tiene `@swc/cli`
  ni `@swc/core` (imagen del 09/12, SWC se agregó el 18/12, commit 5488947). Sin cambios en Docker.
- 2026-12-19 — **Paso 1 terminado y verificado.** `verificar.mjs --rapido`: aprobado. TypeScript (código y
  tests): correcto. Tests unitarios: 1526/1526. Fronteras: correctas. Contenedor `backend` reconstruido y
  encendido sin la aplicación (`sleep infinity`), y detenido después de la verificación. Paso 2 sin iniciar.
- 2026-12-19 — Paso 2 iniciado.
- 2026-12-19 — Paso 2 escrito. En esta máquina: 473/473 tests de `quoting` ejecutados, lint, formato y fronteras en verde; `quoting.module.spec.ts` no carga y tsc falla (7 errores) por los paquetes sin instalar. Falta `verificar.mjs --rapido`. El paso queda 🔄.
- 2026-12-19 — **Paso 2 terminado y verificado oficialmente.** `verificar.mjs --rapido`: aprobado. TypeScript
  (código y tests): correcto. Tests unitarios: 1537/1537. Fronteras: correctas. Lint y formato de `quoting` se
  verificaron por separado (la verificación rápida no los corre). La consulta Prisma queda pendiente de
  probarse en integración (paso 7). Contenedor `backend` encendido sin la aplicación (`sleep infinity`) y
  detenido después. Paso 3 sin iniciar.
- 2026-12-19 — Propuesta del paso 3 actualizada (`plan.md` §13): fuente del número de OT identificada (BD4-08), conflicto de D-7 documentado y partes independientes separadas. Sin cambios en código.
- 2026-12-19 — Autorizados los bloques A y B del paso 3; desempate por `id` confirmado (BD4-08). Escritos los
  casos de uso, puertos, fakes y adaptadores ACL. En esta máquina: 31/31 tests de `work-orders`, 504/504 de
  `work-orders` y `quoting`, lint, formato y fronteras en verde; tsc y `quoting.module.spec.ts` fallan solo por
  los paquetes sin instalar. **Falta `summary.delayed` (PO)** y `verificar.mjs --rapido`. El paso queda 🔄.
- 2026-12-19 — **Verificación oficial del paso 3 exitosa.** `verificar.mjs --rapido`: aprobado. TypeScript
  (código y tests): correcto. Tests unitarios: 1557/1557. Fronteras: correctas. Lint y formato de `work-orders`
  se verificaron por separado (la verificación rápida no los corre). Contenedor `backend` encendido sin la
  aplicación (`sleep infinity`) y detenido después. **El paso 3 sigue 🔄:** `summary.delayed` espera la
  definición del PO y el resumen todavía no cumple completamente el contrato. Paso 4 sin iniciar.
- 2026-12-19 — Autorizado adelantar el paso 5 antes del 4. Creados el repositorio Prisma, el mapper y su spec, sin
  modificar archivos existentes. Lint y formato verificados por separado.
- 2026-12-19 — **Verificación oficial del paso 5 (parcial).** `verificar.mjs --rapido`: aprobado. TypeScript
  (código y tests): correcto. Tests unitarios: 1562/1562. Fronteras: correctas. Contenedor `backend` encendido sin
  la aplicación (`sleep infinity`) y detenido después. **El paso 5 sigue 🔄:** las consultas Prisma no se probaron
  contra PostgreSQL; queda para integración (necesita los estados del paso 4). Pasos 4 y 6 sin iniciar.
- 2026-12-19 — Revisión estática del paso 5 (sin bloqueantes) e implementadas las cuatro correcciones autorizadas:
  1. `findById` devuelve `null`, sin consultar, si el ID está fuera del rango de un entero de 32 bits.
  2. El comentario del repositorio aclara el ámbito: listado y contadores filtran `WORK_ORDER` en la consulta;
     detalle e historial lo controlan en el mapper.
  3. El mapper rechaza un nombre de estado desconocido, además de uno de otro ámbito, sin aserción de tipo
     (5 casos nuevos en su spec).
  4. `countByStatus` ignora los estados desconocidos; el mapper de órdenes e historial los rechaza.
- 2026-12-19 — **Verificación oficial de las correcciones del paso 5, aceptada.** `verificar.mjs --rapido`:
  aprobado. TypeScript (código y tests): correcto. Tests unitarios: 1567/1567. Fronteras: correctas. Lint y
  Prettier aprobados en el host. La verificación rápida no ejecuta integración. **El paso 5 sigue 🔄:** quedan
  pendientes de integración las consultas reales de Prisma contra PostgreSQL y el test específico del ID fuera
  de rango. Pasos 4 y 6 sin iniciar.
- 2026-12-19 — Primera integración del repositorio (ejecutada por el desarrollador): 32/34. Fallaron las listas de
  32.767 y 70.000 ids en `count()`: con `in`, Prisma manda un parámetro por id y supera su máximo por consulta.
- 2026-12-19 — Aprobado pasar cada lista como un solo parámetro (`= ANY($n::int[])`), manteniendo D11-A. `search`
  filtra, ordena, pagina y cuenta en SQL parametrizado y lee la página con Prisma. Sin cambios en el puerto ni en
  el mapper. `verificar.mjs --rapido`: aprobado (1567/1567 unitarios, TypeScript y fronteras).
- 2026-12-19 — **Paso 5 terminado y verificado.** Integración contra el PostgreSQL efímero de Testcontainers,
  ejecutada por el desarrollador: 36/36, con las listas de 32.767 y 70.000 ids. Contenedor `backend` detenido.
  La HU sigue abierta: paso 3 sin completar (`summary.delayed`), paso 4 y siguientes pendientes.
- 2026-12-20 — Respuestas del PO: acciones al Sprint 5; `summary.delayed` según el contrato §3.17 (se levanta
  D-7); número `OT-0031` sobre `work_order.id` (D-9 resuelta). Investigado el atraso: HU-29 (DTC-15) solo pone la
  marca y no está implementada; los días de atraso los exigen HU-19 y el contrato. D-8 sigue abierta (D-8a y
  D-8b). El paso 3 sigue 🔄 hasta implementar y verificar `summary.delayed`. Sin cambios en código ni en la
  documentación normativa. HU-19 sin autorización de cierre ni merge.
- 2026-12-20 — **D-8b resuelta** por decisión funcional: HU-29 (DTC-15) detecta la demora y registra
  `delayed_at`; HU-19 calcula `delayDays` al consultar, desde la entrega pactada hasta la fecha del día
  (contrato §3.17), `0` sin la marca, sin persistirlo. Revisados `delayDays()` y sus specs: el código coincide.
  Propuestas dos pruebas (detalle con atraso y los cuatro estados abiertos), sin escribir. D-8a sigue
  pendiente. Sin cambios en código ni verificaciones.
- 2026-12-20 — **D-8a resuelta:** los días se congelan al entrar en `FINISHED` (se conservan en `DELIVERED` e
  `INVOICED`) o en la fecha de cancelación desde un estado abierto; sin la marca, `0`. El historial
  (`changed_at`) da la fecha sin cambiar el esquema. La diferencia con el contrato §3.17 queda pendiente de
  aclaración normativa. Propuestos los bloques A (`summary.delayed`) y B (D-8a), sin autorizar. Sin cambios en
  código ni verificaciones.
- 2026-12-20 — **Paso 3 terminado y verificado.** Implementado `summary.delayed` en `ListWorkOrders`: cuenta las
  OT demoradas de los cuatro estados abiertos, sin importar los filtros del listado. `verificar.mjs --rapido`:
  aprobado. TypeScript (código y tests): correcto. Tests unitarios: 1573/1573. Fronteras: correctas. Contenedor
  `backend` encendido sin la aplicación (`sleep infinity`) y detenido después. La lógica se verificó con pruebas
  unitarias; los filtros de demora del repositorio ya tienen integración contra PostgreSQL, pero el indicador
  completo no tiene todavía una prueba de integración propia. Bloque B (D-8a) y paso 4 sin iniciar.
- 2026-12-20 — D-8a se registra como paso 5b: no era parte del alcance del paso 3, que sigue ✅. No reabre los
  pasos 1, 3 ni 5. El 5b incluye la cobertura que falta del escenario 34. El paso 4 no depende de él; el paso 6
  sí. Sin cambios en código ni verificaciones.
- 2026-12-20 — Paso 4 escrito: ocho estados `WORK_ORDER` en `minimal.sql` y migración de datos
  `20261220152045_add_work_order_read_permission` (`work-order:read` para `JT` y `ERP`), escrita a mano y sin
  cambios de esquema.
- 2026-12-20 — Verificación del paso 4 en un PostgreSQL desechable, ejecutada por el desarrollador: 21
  migraciones aplicadas, seed correcto y esquema al día; 8 estados `WORK_ORDER` (`PREVIEW` 3, `QUOTE` 5,
  `QUOTE_REQUEST` 4); el permiso existe una sola vez y solo lo tienen `JT` y `ERP`; repetir el seed y el SQL de
  la migración termina sin errores. Contenedor eliminado. **El paso 4 sigue 🔄:** falta la integración del
  repositorio con los estados sembrados. La base de desarrollo todavía no tiene la migración ni los estados.
- 2026-12-20 — **Paso 4 terminado y verificado.** Integración del repositorio con los estados sembrados,
  ejecutada por el desarrollador contra el PostgreSQL efímero de Testcontainers: 36/36. Contenedor `backend`
  detenido después. El desarrollador toma como suficiente el `migrate status` de la base desechable, sin
  ejecutar `init.mjs` contra desarrollo: esa base recibirá la migración y los estados en el próximo
  `make dev-up`. Paso 5b sin iniciar.
- 2026-12-21 — **Paso 5b terminado y verificado.** Cambios: `ClockPort.dateOf` con la zona del negocio y
  actualización explícita de los siete relojes falsos; `frozenAt` en el snapshot; `delayDays(today, dateOf)`
  congela en el primer cambio a `FINISHED` o `CANCELLED` (orden por fecha y luego id, desde el mapper) y falla si
  una orden cerrada y demorada no tiene ese cambio; listado y detalle informan siempre un número. Verificación:
  unitarias 1592/1592, tsc de código y de pruebas, lint, formato y fronteras en verde (contenedor aislado, sin
  base); integración del repositorio 47/47 ejecutada por el desarrollador contra Testcontainers. Notas: el
  desempate por id no es observable por prueba (a igual instante la fecha es la misma) y se verificó leyendo el
  código; de los relojes falsos solo el de `work-orders` se ejercita en pruebas, los demás los cubre TypeScript.
  Contrato §3.17 sin tocar (la discrepancia sigue pendiente de aclaración normativa). Paso 6 sin iniciar.
- 2026-12-21 — **Paso 6 escrito, pendiente de revisión del desarrollador** (autorizado completo, sin aprobaciones
  intermedias). Archivos nuevos en `work-orders/infrastructure/`: `http/controllers/work-orders.controller.ts`
  (`GET /work-orders` y `GET /work-orders/:workOrderId`, ambos con `@RequirePermissions('work-order:read')`),
  `http/dto/list-work-orders.request.dto.ts` (page 1, limit 20 máx. 100, status, delayed, search ≤120, order),
  `http/mappers/work-order.response.ts` (arma `code` = `OT-` + id con mínimo cuatro dígitos y deja pasar solo los
  campos del contrato) y `work-orders.module.ts` (importa `QuotingModule` e `IdentityModule`; enlaza el
  repositorio Prisma, los dos adaptadores ACL y el reloj). `app.module.ts` suma `WorkOrdersModule`. Sin filtro
  propio: `WORK_ORDER_NOT_FOUND` sale del filtro global (familia `NotFoundError`). **Novedad respecto del plan:**
  `WorkOrderStatus.allCodes()` (+ spec) en el dominio, para validar `status` sin duplicar la lista de estados.
  Verificación: `verificar.mjs --rapido` ✅ (tsc de código y de pruebas, unitarias 1614/1614, fronteras) en el
  contenedor aislado sin base; lint y formato ✅ dentro del contenedor; `work-orders` 84/84 (incluye el spec del
  módulo, que compone los módulos reales con una base falsa). Contenedor `backend` detenido. No verificado: el
  contrato HTTP (permisos, 400, 404, formas) queda para las pruebas de integración del paso 7; en esta máquina el
  spec del módulo no corre fuera del contenedor por los paquetes sin instalar. Paso 7 sin iniciar.
- 2026-12-21 — **Paso 6 aprobado** tras la revisión técnica focalizada, sin correcciones de código. Revisado: los dos
  endpoints con `@RequirePermissions('work-order:read')` y los guards globales (`APP_GUARD`: sesión y permisos);
  `delayed=false` pasa a `false` (el `ValidationPipe` global no usa conversión implícita; con prueba); `status`,
  `order`, `page`, `limit` y `search` con las reglas del contrato; el detalle y el listado arman cada campo a mano
  y los datos de `quoting` (resumen, plan, pieza) también se arman campo por campo, sin importes; `WORK_ORDER_NOT_FOUND`
  sale del filtro global; `WorkOrdersModule` solo importa `QuotingModule` e `IdentityModule` (sin ciclos; fronteras en
  verde); `allCodes()` sale de la misma lista privada que `openCodes()` y `visibleByDefaultCodes()`. Dos observaciones
  que quedan para el paso 7 y no se tocaron: (1) `workOrderId` usa el pipe compartido, que acepta cualquier entero (`0`,
  negativos, fuera de rango) y lo deja en 404; el contrato pide 400 solo si no es un entero (§5.3); (2) `page` no tiene
  tope en el contrato y el repositorio arma el `OFFSET` con `(page-1)*limit`: una página enorme se prueba en integración.
- 2026-12-21 — Paso 7 en curso: el plan pasa de un archivo `work-orders.int.spec.ts` a tres (listado, detalle y
  acceso), por el límite de cinco `describe` de cinco `it` por archivo. Delegado en `autor-tests`.
- 2026-12-21 — **Paso 7 escrito; sigue 🔄 hasta ejecutar la integración.** `autor-tests` escribió 19 `it` (varios son `it.each`) en tres
  archivos: `list-work-orders.int.spec.ts` (8 en 3 `describe` anidados), `get-work-order-detail.int.spec.ts` (7 en 2) y
  `work-orders-access.int.spec.ts` (4 en 1; el agente había informado 9 en el primero, el recuento real es 8), más `test/shared/contract/work-order.ts` (claves exactas y búsqueda de
  importes) y `test/shared/factories/work-order-db.ts` (datos y limpieza). Escenarios 22 y 23 citados desde
  `authorization.int.spec.ts`. Verificación: `verificar.mjs --rapido` ✅ (tsc de pruebas incluido, unitarias
  1614/1614, fronteras) en el contenedor aislado sin base; lint ✅; formato: tres archivos salían sin formatear y se
  les aplicó `prettier --write` (cambio solo de espacios y comas, comprobado), ahora ✅. **Las pruebas de integración
  no se ejecutaron**: las corre el desarrollador en el paso 8. Dudas del autor (a decidir con el contrato si algún
  `it` falla): nombre del paso `MATERIAL` (`<material> <calidad>`), texto de `details.message`, `category` `TWO_D` de un
  `.pdf`, forma de `thumbnailUrl`, `code` sin relleno con ids de más de cuatro dígitos, ids de fábrica y encargado como
  texto, escenario 5 probado con `IN_CONSTRUCTION`, y una `FINISHED` con marca que es `delayed: true` y cae en `delayed=false`.
  Observaciones del paso 6 cubiertas: ids `0`, `-1` y `2147483648` en 404, y `page=9007199254740991` en 200 vacío (si da
  500 se corrige el código). Paso 8 sin iniciar.
- 2026-12-21 — Decisiones del desarrollador sobre las observaciones del paso 6: (1) `workOrderId` conserva el pipe compartido,
  sin validación positiva local: el contrato solo exige que sea entero; (2) `page` enorme mantiene el comportamiento del
  contrato (200 con `items: []`): se comprueba en integración y, si da error, se corrige sin límites arbitrarios que
  el contrato no define. Paso 8 sin iniciar ni figurar como pendiente de aprobación.
- 2026-12-21 — **Paso 7 ejecutado y en verde.** Integración corrida por el desarrollador en el contenedor aislado
  (`DATABASE_URL` = `postgresql://none:none@127.0.0.1:1/none`, comando `sleep infinity`, PostgreSQL efímero de
  Testcontainers): `get-work-order-detail` 12, `list-work-orders` 24, `work-orders-access` 17 y
  `work-order.repository` 47: 4 suites, 100/100. Sin correcciones de código ni de pruebas. `page=9007199254740991`
  responde 200 con `items: []` y el total real, así que la observación del paso 6 queda resuelta sin tocar el DTO; los
  ids `0`, `-1` y `2147483648` dan 404 y `abc`, `1.5` y `12abc` dan 400, como decidió el desarrollador. Contenedor
  detenido. Pendiente del paso 8: `verificar.mjs` completo (la integración de toda la suite la corre el desarrollador).
- 2026-12-21 — Paso 7 aprobado. **Paso 8 en curso.** Parte que corre el principal en el contenedor aislado (sin base):
  `npm run lint` ✅ y `format:check` ✅ sobre todo el backend; tsc de código y de pruebas, unitarias 1614/1614 y
  fronteras ✅ (`--rapido`). Falta la integración de toda la suite (`test:int:all`), que corre el desarrollador
  con `node scripts/verificar.mjs` contra el contenedor aislado.
- 2026-12-21 — **Paso 8 terminado: verificación completa en verde.** `node scripts/verificar.mjs` ejecutado por el
  desarrollador contra el contenedor aislado (`DATABASE_URL` = `postgresql://none:none@127.0.0.1:1/none`, comando
  `sleep infinity`): tsc de código ✅, tsc de pruebas ✅, lint ✅, formato ✅, unitarias 1614/1614 ✅, integración
  807/807 ✅ (toda la suite, 130 s), fronteras ✅. Marca guardada. Contenedor detenido. Sin correcciones.
  Paso 9 (documentación descriptiva) sin iniciar.
- 2026-12-21 — **Paso 9 terminado: documentación descriptiva.** `docs/arquitectura/backend.md` (estado de `work-orders`:
  consulta en implementación), `docs/testing/pruebas-backend.md` (filas Contrato y Datos, fila `work-orders` en el
  estado actual) y `backend/test/README.md` (`contract/work-order.ts` y `<subsistema>-db.ts`). Sin tocar normativos ni
  desvíos conocidos. Paso 10 (revisión independiente) sin iniciar.
- 2026-12-21 — **Paso 10: revisión independiente (revisor-hu).** Veredicto: requiere cambios, 1 punto (5, tests). `work-order.repository.int.spec.ts`
  es integración sin HTTP (contra `rules/backend-tests.md:17-18`) y repite casos de INT-L y LIST. Salidas: (a) dejar solo lo no
  visible por HTTP y registrar la excepción en `pruebas-backend.md`; (b) pasar los casos a HTTP y borrar el archivo. Decide el
  desarrollador. Observaciones sin ❌ en `revision.md`. Sin cambios de código.
- 2026-12-21 — **Paso 10: corrección del punto 5 (opción a, decidida por el desarrollador).** `autor-tests` recortó
  `work-order.repository.int.spec.ts` (19 → 14 `it`, 47 → 38 casos expandidos): quedan las listas de 32.767 y 70.000 ids,
  los ids fuera de rango y los estados desconocidos o de otro alcance; se quitaron complemento de `delayed`, orden,
  paginación y total. Excepción registrada en `docs/testing/pruebas-backend.md`. Verificación en el host: prettier ✅ y
  `tsc` de pruebas sin errores en archivos de `work-orders` (solo los de paquetes ausentes en el host, ya conocidos).
  Falta que el desarrollador corra la integración y `verificar.mjs --rapido`. Paso 10 sigue en 🔄, sin aprobar.
- 2026-12-21 — **Paso 10: verificación de la corrección.** Primera corrida con un comando mío sin `--experimental-vm-modules`:
  91/91 fallaron por eso (error de entorno, no del código ni de los tests; descartada). Segunda corrida con
  `npm run test:int -- test/modules/work-orders` en el contenedor aislado (`DATABASE_URL` falsa confirmada, comando
  `sleep infinity`): 4 suites, 91/91 ✅ (detalle 12, listado 24, acceso 17, repositorio 38). Contenedor detenido.
  Pendiente: `verificar.mjs --rapido` (marca) y la aprobación del paso 10. Sin aprobar.
- 2026-12-21 — **Paso 10: `verificar.mjs --rapido` tras la corrección.** Ejecutado por el desarrollador: tsc de código ✅, tsc de
  pruebas ✅, unitarias 1614/1614 ✅, fronteras ✅. Marca guardada. Paso 10 sigue en 🔄 hasta que el desarrollador lo apruebe.
- 2026-12-21 — **Inspección de dependencias (solo lectura) y `git fetch` autorizado.** Primer barrido y segundo, tras actualizar las
  referencias (`origin/develop` pasó de 19b169b a 5628384; 3 ramas nuevas). Conclusiones sin cambios: ninguna rama tiene backend de
  HU-14.2, HU-23, HU-29 ni `/files`. Novedades: (a) `develop` trae el backend de HU-22 (vencimiento automático de cotizaciones, con su
  scheduler) y el frontend de HU-19 y de DTC-231 y DTC-252; (b) el frontend de HU-19 (`features/work-orders`) consume las claves
  exactas de nuestra respuesta (`WorkOrder`, `summary`, `plannedSteps`, `documents`, `history`), sin diferencias de forma; (c) `git merge-tree`
  (sin tocar nada) anticipa conflictos al integrar `develop`: `.claude/plans/HU-19/escenarios.md` (add/add: el frontend creó el suyo en la misma carpeta),
  `backend/test/README.md` y `docs/arquitectura/backend.md`. Sin resolver.
- 2026-12-21 — **Paso 11: cierre como entrega parcial.** *(Criterio reemplazado por decisión del usuario; ver la entrada siguiente. Se conserva como registro.)*
  Entrega: consulta de piezas individuales. Pendiente: componentes y ensambles (HU-14.2). Paso 10 sin aprobar.
- 2026-12-21 — **Criterio del paso 11 cambiado por decisión del usuario.** HU-19 no se cierra como entrega parcial: queda **abierta, preparada y sin mergear**,
  en espera de HU-14.2, HU-23 y HU-29, para completarla y cerrarla de forma integral. Paso 11 vuelve a ⏳ (en espera); el estado de
  "entrega parcial" deja de existir como estado final. Se conservan los resultados de pruebas y verificaciones ya hechos. DTC-245 sigue
  fuera de alcance. El paso 10 sigue pendiente de aprobación explícita. Sin commits ni merge.
