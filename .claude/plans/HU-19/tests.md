# Plan de tests — HU-19 Consultar Órdenes de Trabajo

Escrito por: principal. Ubica cada escenario de `escenarios-back.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

**Implementación autorizada paso a paso y en curso. HU-19 sigue abierta, con pasos pendientes y sin autorización
de cierre ni merge** (el estado de cada paso está en `progreso.md`). "D-n" remite a la decisión n de `plan.md`
(§2 criterios base, §9 pendientes).

Rutas (bajo `backend/`):

- `ENT` = `src/subsystems/work-orders/core/domain/entities/work-order.entity.spec.ts`
- `LIST` = `src/subsystems/work-orders/core/application/use-cases/list-work-orders.use-case.spec.ts`
- `QUO` = `src/subsystems/quoting/core/application/use-cases/get-work-order-item-data.use-case.spec.ts`
- `INT-L` = `test/modules/work-orders/list-work-orders.int.spec.ts` (listado, filtros, validación de parámetros)
- `INT-D` = `test/modules/work-orders/get-work-order-detail.int.spec.ts` (detalle, 404 y 400 de la ruta)
- `INT-A` = `test/modules/work-orders/work-orders-access.int.spec.ts` (401 y 403 de los dos endpoints)

## Escenario → test

| # | Nivel | Archivo › describe › it | Estado |
| --- | --- | --- | --- |
| 1 | I | INT-L › `GET /work-orders` › sin filtros excluye facturadas y canceladas, más recientes primero (`code`: `OT-` + id, D-9) | ✅ |
| 2 | I | INT-L › `GET /work-orders` › filtra por estado | ✅ |
| 3 | U | LIST › muestra facturadas o canceladas si se filtran | ✅ |
| 4 | I | INT-L › `GET /work-orders` › busca por descripción parcial sin distinguir mayúsculas | ✅ |
| 5 | I | INT-L › `GET /work-orders` › combina estado y descripción | ✅ |
| 6 | U | LIST › sin coincidencias devuelve lista vacía y total 0 | ✅ |
| 7 | I | INT-L › `GET /work-orders` › `order=asc` invierte el orden | ✅ |
| 8 | U | ENT › `delayDays` › OT demorada en construcción conserva el estado (D-1, D-6) | ✅ |
| 9 | I | INT-L › `GET /work-orders` › indicadores con la demorada identificada | ✅ |
| 10 | I | INT-D › `GET /work-orders/{id}` › devuelve el detalle (D-2) | ✅ |
| 11 | I | INT-D › `GET /work-orders/{id}` › ni la lista ni el detalle traen importes (D-3) | ✅ |
| 12 | I | INT-A › acceso › `JT` y `ERP` acceden (D-4) | ✅ |
| 13 | U | ENT › `countsAsDelayed` › en los cuatro estados abiertos (D-1) | ✅ |
| 14 | U | ENT › `delayDays` › sin marca es 0 | ✅ |
| 15 | → | cubierto por el escenario 11 (INT, sin importes) | — |
| 16 | I | INT-A › acceso › `EC` recibe 403 | ✅ |
| 17 | I | INT-A › acceso › `AT` recibe 403 (tabla de roles con el 16) | ✅ |
| 18 | I | INT-A › acceso › `ER` recibe 403 | ✅ |
| 19 | I | INT-A › acceso › `AS` recibe 403 | ✅ |
| 20 | I | INT-A › acceso › con dos roles alcanza con uno | ✅ |
| 21 | I | INT-A › acceso › sin token 401 | ✅ |
| 22 | → | guard global, ya cubierto por `test/modules/identity/authorization.int.spec.ts` (verificar el `it` al escribir) | — |
| 23 | → | ídem 22 | — |
| 24 | I | INT-D › `GET /work-orders/{id}` › inexistente 404 | ✅ |
| 25 | I | INT-D › `GET /work-orders/{id}` › id no entero 400 | ✅ |
| 26 | I | INT-L › validación de parámetros (tabla) › `page` | ✅ |
| 27 | I | INT-L › `limit` | ✅ |
| 28 | I | INT-L › `status` | ✅ |
| 29 | I | INT-L › `delayed` | ✅ |
| 30 | I | INT-L › `search` | ✅ |
| 31 | I | INT-L › `order` | ✅ |
| 32 | U | LIST › pagina con valores por defecto y total global | ✅ |
| 33 | I | INT-L › `GET /work-orders` › busca sin distinguir acentos | ✅ |
| 34 | U | LIST › `delayed=true` solo estados abiertos; la lista devuelve las demoradas de los cuatro estados abiertos (`list-work-orders.use-case.spec.ts`) | ✅ |
| 35 | U | LIST › `delayed=false` es el complemento | ✅ |
| 36 | U | LIST › `summary` ignora los filtros | ✅ |
| 37 | U | LIST › desempata por número | ✅ |
| 38 | I | INT-L › `GET /work-orders` › forma exacta del elemento (`code`: D-9) | ✅ |
| 39 | I | INT-D › `GET /work-orders/{id}` › forma exacta del detalle, pieza individual (conjuntos: HU-14.2; `code`: D-9) | ✅ |
| 40 | U | QUO › plan cotizado de una pieza individual, en orden y sin importes. La parte de componentes se difiere a HU-14.2 (D-10) | ✅ |
| 41 | U | QUO › archivos del ítem de una pieza individual, con `componentPath` vacío. La parte de componentes se difiere a HU-14.2 (D-10) | ✅ |
| 42 | I | INT-D › `GET /work-orders/{id}` › historial ascendente, sin la marca | ✅ |
| 43 | — | fuera de HU-19 por D-5: lo cubre DTC-245. El escenario se conserva | — |
| 44 | U | ENT › `delayDays` › días corridos desde la entrega pactada | ✅ |
| 45 | U | ENT › `countsAsDelayed` › una finalizada con marca no cuenta como demorada (D-1); sus días congelados (D-8a) están en `work-order.entity.spec.ts:53-57` | ✅ |
| 46 | U | ENT › no se considera demorada sin la marca, aunque la fecha haya pasado (D-6) | ✅ |

Además, sin escenario propio: LIST › detalle inexistente y actor `SYSTEM` en un cambio sin usuario (en el spec
del caso de uso de detalle); spec del caso de uso de `quoting` que devuelve los ids de ítem por descripción (D-11, alternativa A).

`summary.delayed` (LIST) ✅: cuenta las demoradas en los cuatro estados abiertos, con `MATERIAL_ORDERED`; no
cuenta una finalizada con marca ni una abierta sin marca; los filtros del listado no lo cambian. Probado con
pruebas unitarias (1573/1573, 2026-12-20). Los filtros de demora del repositorio tienen integración contra
PostgreSQL (tabla de abajo), pero el indicador completo todavía no tiene una prueba de integración propia.

Datos del escenario 9: los de "Datos fijos" de `escenarios.md` (la demorada es la OT C, `IN_CONSTRUCTION`).

## Integración del repositorio (pasos 5, 5b y 10) — recortada a 38 casos — 38/38 ✅ (2026-12-21; 47/47 antes del recorte)

Archivo: `test/modules/work-orders/work-order.repository.int.spec.ts`, con
`test/shared/factories/work-order.factory.ts`. Prueba `PrismaWorkOrderRepository` directamente, sin HTTP.
Desde la revisión (paso 10, punto 5) es una excepción registrada en `docs/testing/pruebas-backend.md`: conserva solo lo que por HTTP no se puede verificar de forma razonable (listas de 32.767 y 70.000 ids, ids fuera del rango de 32 bits, estados desconocidos o de otro alcance). Se eliminaron el complemento de `delayed`, el orden, la paginación y el total (2 + 2 + 2 + 1 + 1 expandidos, más la fila de 100 ids), que ya cubren HTTP y los unitarios. Corre contra el PostgreSQL efímero de Testcontainers. La
ejecutó el desarrollador a mano.

| Grupo | Qué cubre | Estado |
| --- | --- | --- |
| Filtros | Estados; ítems combinado con estado; lista vacía; sin lista de ítems (el complemento de `delayed` se quitó: lo cubre HTTP) | ✅ |
| Orden y paginación | Solo las listas extensas de 32.767 y 70.000 ids; el orden, la paginación y el total se quitaron (los cubre HTTP) | ✅ |
| Listas extensas | 32.767 y 70.000 ids de ítem; con 70.000, además, demoradas y no demoradas en orden descendente | ✅ |
| Contadores y detalle | Cantidad por estado; estados desconocidos o de otro alcance; mapeo de campos; inexistente y fuera de rango | ✅ |
| Historial | Orden por fecha y por `id`; vacío; estados desconocidos o de otro alcance | ✅ |
| Fecha de corte (5b) | Primer cambio a `FINISHED` o `CANCELLED` en `findById` y `search` (10 casos: entregada, facturada histórica, cancelada, dos cortes, mismo instante, abierta con corte previo, sin historial, salir de `FINISHED`, otro alcance); cada orden de la página con la suya | ✅ |

La suite inserta los estados `WORK_ORDER` si no existen. Desde el paso 4 el seed los trae con esos nombres
(comprobado en una base desechable, 2026-12-20). Repetida la suite con ellos sembrados: 36/36 (2026-12-20). No
reemplaza a las filas I de la tabla de escenarios, que son HTTP y siguen pendientes.

## Pruebas unitarias del paso 6 (HTTP) — ✅ 2026-12-21

| Spec | Qué cubre |
| --- | --- |
| `list-work-orders.request.dto.spec.ts` | Valores por defecto (página 1, límite 20), conversión de números y de `delayed` (`false` no es ausente), rechazo de página, límite (0 y 101), estado, `delayed`, `search` de 121 caracteres y `order` inválidos; acepta 120; rechaza un parámetro que el contrato no define |
| `work-order.response.spec.ts` | `code` (`OT-0031`, `OT-10000`); forma exacta del listado y del detalle; el recurso no deja pasar campos ajenos al contrato |
| `work-orders.module.spec.ts` | El módulo resuelve su controlador y enlaza cada puerto con su adaptador |
| `work-order-status.vo.spec.ts` | `allCodes()` |

No reemplazan a las filas I (permisos 401/403, 400, 404, formas sobre HTTP): son del paso 7.

## Integración HTTP (paso 7) — 53/53 ✅ (2026-12-21)

Archivos: INT-L (8 `it`), INT-D (7) e INT-A (4), con `test/shared/contract/work-order.ts` y
`test/shared/factories/work-order-db.ts`. Ejecutadas por el desarrollador en el contenedor aislado (`DATABASE_URL` falsa, PostgreSQL efímero
de Testcontainers): los 4 archivos de `work-orders` dan 100/100 (53 nuevas más las 47 del repositorio, antes del recorte del paso 10; después, 53 + 38 = 91 casos: 91/91 ✅ el 2026-12-21, `npm run test:int -- test/modules/work-orders` en el contenedor aislado). Los escenarios 22 y 23 los cubre `test/modules/identity/authorization.int.spec.ts` (el
guard es global). Escenario 5 probado con `IN_CONSTRUCTION` porque hay una sola `PENDING_CONSTRUCTION`.

## Overrides para el autor-tests

`FileStoragePort` (`src/subsystems/files/core/domain/ports/file-storage.port.ts`) por
`test/shared/fakes/file-storage.fake.ts`, y `ClockPort` para fijar la fecha del día.

Las OT no se pueden crear por la API (CU-23 no está en el backend): se necesita una factory nueva
`test/shared/factories/work-order.factory.ts` que las inserte en la base.

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | 15 aprox. | 69 `it`/`it.each` en 12 specs (conteo del revisor, 2026-12-21; suite completa 1614/1614) |
| Integración | 26 aprox. | 33 `it`/`it.each` (19 HTTP en 3 archivos + 14 del repositorio, excepción); 91 casos expandidos, 91/91 ✅ |

La proporción queda cargada a integración porque buena parte de los escenarios son del contrato HTTP
(permisos, validaciones, formas). Se revisa al escribirlos.

## Revisión manual

- Escenario 10: las acciones según el estado están fuera de HU-19 y previstas para el Sprint 5 (D-2).

## Datos reales y simulados

| Escenarios | Cómo se preparan | Se vuelve a verificar con |
| --- | --- | --- |
| Listado, filtros, indicadores, permisos, detalle de pieza individual | OT e historial insertados por `work-order.factory.ts` | HU-23 |
| 8, 9, 13, 34, 35, 45, 46 (demora) | `delayed_at` puesto por la factory | DTC-15 |
| 40, 41 (parte de conjuntos) | No se preparan ni se prueban: sin estructura de componentes hasta HU-14.2 | HU-14.2 |

Los tests unitarios no dependen de ninguna de esas HU. Los de integración necesitan antes los estados
`WORK_ORDER` y el permiso (paso 4); la factory no los crea, para no ocultar que falten.

## Lo que queda sin test por decisiones pendientes

| Qué | Motivo |
| --- | --- |
| Conjuntos (parte de los escenarios 39, 40 y 41) | D-10, HU-14.2 |

D-8b resuelta (2026-12-20): `delayDays` se calcula al consultar y sin la marca es `0`.
D-8a resuelta (2026-12-20): se congela al entrar en `FINISHED` o al cancelar desde un estado abierto.

Pruebas del paso 5b (✅ 2026-12-21): días congelados en estados cerrados, `it.each` en los cuatro abiertos, cerrada sin
marca y cerrada con marca sin historial (entidad); detalle con `delayDays` abierto y congelado; lista con
`delayed=true` en los cuatro estados abiertos (escenario 34) y días hasta el corte en una finalizada; `dateOf` del
reloj (zona del negocio, zona recibida y `today`); mapper; 11 casos de integración del corte tomado del historial.
El desempate por id no se puede observar por prueba: se verificó leyendo el código.
