# Progreso — HU-19 Consultar Órdenes de Trabajo

Estado: esperando-usuario: paso 3 sin completar (`summary.delayed`, PO) y paso 4 sin autorizar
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
| 3 | Puertos, casos de uso y adaptador ACL de `work-orders` + specs | `work-orders/core/**`, `persistence/in-memory/**`, `acl/**` | `verificar.mjs --rapido` | 🔄 | 2026-12-19 |
| 4 | Permiso `work-order:read` (migración) y estados en el seed; la crea y aplica el desarrollador | `prisma/seed/minimal.sql`, migración nueva | migraciones al día (`init.mjs`) | ⏳ | |
| 5 | Persistencia: repositorio Prisma + mapper | `work-orders/infrastructure/persistence/prisma/**` | `verificar.mjs --rapido` | ✅ | 2026-12-19 |
| 6 | HTTP y módulo (necesita D-8 y D-9) | `work-orders/infrastructure/**`, `app.module.ts` | `verificar.mjs --rapido` | ⏳ | |
| 7 | Tests de integración (los escribe el autor-tests; se muestran) | `backend/test/**` | `verificar.mjs --rapido` (compilan) | ⏳ | |
| 8 | Verificación completa | — | `verificar.mjs` | ⏳ | |
| 9 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md` | relectura contra el código | ⏳ | |
| 10 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ⏳ | |
| 11 | Cierre (pendiente mientras falten los conjuntos, HU-14.2) | `.claude/plans/HU-19/**` | — | ⏳ | |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Cotejo con Jira (DTC-7) — 2026-12-19

Fuente del lado Jira: la descripción que pegó el desarrollador (el conector no accede al sitio del proyecto).

### HU contra Jira

Historia (Como / Quiero / Para) y los 12 escenarios **coinciden**; solo cambia el formato. **Sin cotejar:**
título y sprint de la tarea, que no vinieron en el texto.

### Jira / HU contra el contrato de sprint 4

Hay diferencias de alcance en los esc. 8, 10 y 11, pendientes de definición (ver `escenarios.md`). Coinciden en: exclusión por defecto de `INVOICED` y `CANCELLED` (esc. 1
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

- `MATERIAL_ORDERED` no entra en ningún indicador (contrato §3.17, `summary`).
- `delayDays` se calcula hasta la fecha del día si `delayed`: en una OT finalizada o entregada con la marca
  seguiría creciendo. No ocurre en Sprint 4 porque las OT no avanzan.
- Formato del número de OT (`OT-0031`): punto abierto P-15, a confirmar con el cliente.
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

1. Esc. 10: acciones según el estado (el contrato las pone en el Sprint 5).
2. Esc. 8: estados que se marcan como demorados (En construcción o los cuatro abiertos).
3. Esc. 11: ausencia de datos económicos (solo `JT` o todos los roles).
4. DOC-41: matrices de permisos con CU-19 solo para el `JT`.
5. P-15: formato del número de OT, a confirmar con el cliente.
6. DTC-15: control diario que pone la marca; su programación depende de un ADR (ADR-025 en "Propuesta").
7. `MATERIAL_ORDERED` fuera de los indicadores.
8. D8: `delayDays` en una OT con marca en `FINISHED`, `DELIVERED`, `INVOICED` o `CANCELLED`. `delayDays()`
   devuelve `null` en esos cuatro estados: falta la definición, no es un valor a informar. Sin test.
9. Sprint de DTC-7 sin verificar en Jira.
10. Momento en que una OT se ve demorada: al visualizarla (HU) o cuando corre el control (contrato).
11. Contrato §3.17: el ejemplo dice "martes 23/12/2026" y es miércoles.
12. Sin `message` definido para los errores de validación de los parámetros de consulta.
13. `/files`: para un rol sin acceso el contrato dice `404` y también lista `403`; no dice si el acceso del
    `JT` depende del estado de la OT.

14. Rendimiento: con D11-A la lista de ids crece con el historial; reevaluar B si las mediciones lo
    justifican.

15. D-7 contra el contrato: una `MATERIAL_ORDERED` demorada, ¿cuenta en `summary.delayed`? Del PO. Impacto en
    `plan.md` §13.1.
16. Desempate por número (esc. 37): **confirmado** `work_order.id` (BD4-08). Revisar el orden si P-15 cambia
    el criterio de numeración (`plan.md` §13.2).

Entorno: levantar `make dev-up` antes del primer paso que verifica.

## Bitácora

- 2026-12-19 — Arranque: HU y contrato resueltos, rama verificada.
- 2026-12-19 — Cotejo con Jira pendiente: el conector solo accede a `vittoclub.atlassian.net` y DTC-7 no existe ahí.
- 2026-12-19 — El desarrollador pegó la descripción de DTC-7. Cotejo: historia y 12 escenarios coinciden; título y sprint sin cotejar. Frenado antes de la especificación.
- 2026-12-19 — Título confirmado y especificación aprobada. `escenarios.md` escrito por analista-spec: 46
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
