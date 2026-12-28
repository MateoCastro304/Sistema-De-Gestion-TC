# Plan: optimizar los tests de integración del backend

Estado: pasos 1 a 5 commiteados (`0284ba6`, `0ee6bd5`, `4235c97`). Pasos 6 y 7 hechos y verificados (§0.e), sin
commit. El paso 8 (opcional) no se hace y del 9 no se toca la CI, por decisión del desarrollador; quedaron al día
la guía y el ADR-010. **Plan terminado**
Rama: `refactor/optimize-integration-test`
Fecha: 2026-12-26

## 0.e Pasos 6 y 7 (2026-12-27)

**Hecho.** Un `400` de forma por endpoint; id de ruta inválido y precedencia, uno por recurso. En
`work-order.repository` quedó solo el tamaño de 70.000 ids y en `identity-persistence`, 9 de 19 (lo que solo la
base puede demostrar). Salieron 125 casos: 32 de solicitudes de cotización, 53 de cotizaciones, 29 del resto y 11
de persistencia y repositorio. Lo que no cubría ningún unitario pasó a specs de DTO.

**Resultado.** Integración: de 860 a 735 (1025 al empezar el paso 4). Unitarias: 2240. 28 cupos bajan, ninguno
sube. `verificar.mjs` completo en verde, integración en 61 s.

**No se recortó.** Los `404` repetidos por recurso (la regla dice uno; ningún paso los pedía) ni las filas de
éxito de más.

**Teléfono de proveedores.** Decidido: queda como está.

## 0.d Pasos 4 y 5 (2026-12-27)

**Paso 4.** Proveedores quedó en `test/modules/supplier/suppliers.int.spec.ts` (27 casos: los 16 que corrían más
`GET :id`, `PATCH` y `DELETE`, que no tenían ninguno). Se borraron `int/`, `api/` y `jest-api.config.ts`. Los
400 que solo estaban en `api/` pasaron a tres specs de DTO (15 casos). Cierra A-06.

**Paso 5.** `identity/authorization` tiene la tabla ruta → roles (67 rutas); una ruta sin fila la hace fallar
(probado con una ruta temporal). Las suites ya no prueban `401` ni `403` por rol: salieron 177 casos y la suite
`work-orders-access`.

**Resultado.** Integración: de 1025 a 860; `verificar.mjs` completo en verde (2209 unitarias). La integración
tarda de 46 a 108 s según el estado de la máquina.

**Pendiente de decisión.**

- Teléfono de proveedores: el backend lo devuelve sin espacios ni guiones y el ejemplo del contrato (:2731), tal
  como se envió. Ningún test fija ninguno de los dos.
- La tabla de roles sigue el contrato donde la matriz RBAC dice otra cosa (`POST /suppliers`,
  `POST /materials`, `GET /work-orders`).
- «La base sin cambios» después de un `403` se comprueba solo en `POST /suppliers`.

**Visto al verificar.** Con poca RAM libre, el contenedor no pudo listar `/app/test/modules` (`ENOMEM`, 9p de
Docker Desktop) en corridas seguidas; la siguiente volvió a dar 860.

## 0.c Paso 3 (2026-12-27)

**Hecho.** No hay tope fijo (el desarrollador pidió flexibilidad): cada test declara un motivo de una lista
cerrada, cada endpoint que escribe responde un mínimo y el cupo del archivo sale de las filas del plan de tests
aprobado. `scripts/presupuesto-integracion.json` arranca con la cantidad actual de las 69 suites (937 pruebas;
la de autorización está exenta). `verificar.mjs` completo falla si un archivo supera su cupo o no lo tiene;
avisa si ejecuta menos, y lista los cupos que suben respecto de `develop`. Reglas en `backend-tests.md`,
`autor-tests`, `revisor-hu`, la skill, la plantilla `tests.md` y las dos guías. Probado: con los cupos
adulterados falla; con los reales, verde. El 403 queda en uno por endpoint hasta la tabla del paso 5.

**Sin verificar.** Las reglas no se probaron con una HU real. Los cupos actuales incluyen lo redundante: el
recorte es de los pasos 6 y 7.

| Motivo | Cuántos |
| --- | --- |
| Éxito y lo que queda guardado | 1 o 2 por endpoint |
| Regla que depende de la base | 1 por código de error |
| Comunicación entre módulos (puerto + ACL) | los que hagan falta: cada cruce y cada resultado que cambia la respuesta o lo guardado |
| Transacción, concurrencia, restricción de la base | los que hagan falta |
| `400`, `403`, `404` | 1 representativo |

Mínimo de cada endpoint que escribe (un test o «no aplica» con su razón): qué guarda en cada tabla, qué errores
dependen de los datos, con qué módulos se comunica, qué pasa si falla a mitad de camino y si dos pedidos pueden
chocar. Un test que entra en dos motivos se cuenta una vez.

**Aparte.** `correr.mjs` da 299 de 301: los dos casos «G10 sin HU activa» dependen de que no haya HU abiertas.

## 0.b Resultado del paso 2 (2026-12-27)

**Cambios.** `global-setup` clona la base ya preparada (`test_w<n>`), `worker-database.ts` apunta cada worker a la
suya, `test/int-all/` reparte las suites por tamaño de archivo (reemplaza a `int-all.entry.spec.ts`) y
`INT_WORKERS` fija los workers. Lo de `test/shared/` y la guarda de `work-order.repository` lo escribió
`autor-tests`, con autorización del desarrollador.

| Workers | Corrida completa | Pico de memoria (todos los contenedores) |
| --- | --- | --- |
| 1 | 146 s | 1,7 GB |
| 2 | 93 s | 2,2 GB |
| 3 | 72 s (63 a 67 s al repetir) | 2,5 GB |
| 4 | 74 s | 2,8 GB |

**Valor por defecto.** La mitad de los núcleos y como mucho 3 (no un 3 fijo, como decía el §5): así una
máquina chica o el CI usan menos sin configurar nada.

**Verificado.** 1025 de 1025 en las 9 corridas completas; `test:int` con `--maxWorkers=2` sobre `identity` y
`customers` (346); un corte forzado no deja Jest ni el PostgreSQL de pruebas vivos.

**Sin verificar.** El CI (usa el valor por defecto hasta el paso 9) y otra máquina.

## 0. Resultado del paso 1 (2026-12-27)

**Causa del cuelgue.** El backend llegaba al PostgreSQL de Testcontainers por `host.docker.internal`, o sea
por el reenviador de puertos de Docker Desktop. A veces no contestaba el `SYN` de una conexión nueva: quedaba
en `SYN_SENT` más de 30 s y, como `pg` no tiene límite para conectar, vencía la prueba. Sin `forceExit`, el
proceso además no terminaba nunca.

**Cambios.**

- `docker-compose.dev.yaml`: se quitó `TESTCONTAINERS_HOST_OVERRIDE`. Testcontainers detecta la puerta de
  enlace de la red bridge.
- `jest-integration*.config.ts`: `forceExit`.
- `scripts/verificar.mjs`: límite de 8 minutos para integración, dentro del contenedor.

**Mediciones** (1025 tests):

| Camino | Corridas con timeout | Duración |
| --- | --- | --- |
| `host.docker.internal` | 6 de 10 | 172 a 373 s (las de diagnóstico incluyen observadores) |
| Puerta de enlace (`172.17.0.1`) | 0 de 6 | 114 a 124 s |

**Sigue pendiente.**

- En `int-all`, un `afterAll` vencido sigue corriendo y puede cerrar la app de la suite siguiente
  (`getPrisma()` es compartido). Ya no tiene el disparador conocido; arreglarlo toca `test/shared/harness/`.
- El hook `guardia` (G10) reserva `*.int.spec.ts` y `test/shared/` al `autor-tests` mientras haya HU sin
  cerrar. Bloquea los pasos 2 y 4 a 7: hay que decidir cómo seguir antes de empezarlos.
- Las estimaciones del §5 son de antes: la corrida en serie ya bajó a unos 2 minutos.
- `auditoria-devops.md` (AUD-07) y `backlog-devops.md` mencionan `host.docker.internal`; no se editaron.

## 1. Lo que se midió

Una corrida de `test:int:all` con reporte JSON, en la máquina de desarrollo (i5-11400H, 12 hilos, Docker
con 8 GB).

| Dato | Valor |
| --- | --- |
| Resultado | 998 tests: 996 pasan, 2 fallan (el 26/12 antes habían pasado los 998: son intermitentes) |
| Duración que informa Jest | 242 s |
| Suma de las duraciones de los tests | 161 s |
| Perdido en esta corrida por un cuelgue | unos 61 s (un test de 30 s y después un `afterAll` de 30 s) |
| Corrida sana (estimada) | unos 180 s: 130 s de tests y 50 s de costo fijo (base, transpilación, 67 arranques de la app) |
| Memoria | proceso de Jest 0,8 GB; contenedor `backend`, pico de 2 GB |

### El proceso no termina cuando algo se cuelga

`modify-quote-item-components` («recalcula cantidades efectivas y costos por unidad») superó los 30 s,
después se venció su `afterAll`, la app quedó sin cerrar y el proceso de Jest **no salió nunca**
(«Jest did not exit»). Seguía vivo 24 minutos después.

- `make backend-test-int` queda colgado sin límite.
- `verificar.mjs` corta a los 10 minutos (`scripts/lib/docker.mjs`), pero solo mata el cliente: el proceso
  puede quedar vivo dentro del contenedor.
- La causa del primer timeout **no está determinada**.

### Dónde están los tests

| Grupo | Tests | Tiempo |
| --- | --- | --- |
| `quoting` | 437 | 116 s |
| `identity` | 228 | 22 s |
| `customers` | 118 | 6 s |
| `work-orders` | 93 | 8 s |
| Resto | 122 | 9 s |

Clasificación aproximada, por el título de cada test (fuera de la suite central de autorización):

| Tipo | Tests | Tiempo |
| --- | --- | --- |
| 400 de cuerpo o filtros | 102 | 11 s |
| 403 por rol | 96 | 11 s |
| 401 sin sesión | 70 | 7 s |
| Id de ruta inválido | 24 | 3 s |
| Precedencia entre errores | 9 | 1 s |
| Suite `identity/authorization` | 88 | 2 s |

**Conclusión.** Recortar mejora el mantenimiento, pero ahorra poco tiempo (un test cuesta 130 ms en
promedio). El tiempo se gana con paralelismo, y la confiabilidad, arreglando el cuelgue.

## 2. Hallazgos de redundancia

1. **401 y 403 repetidos.** `authorization.int.spec.ts` ya recorre **todas** las rutas registradas y exige
   401. Además lista 24 rutas a mano, y cada suite vuelve a probar 401 y 403 rol por rol, sembrando datos y
   comparando la base.
2. **Varios 400 por endpoint**, contra la regla vigente (uno representativo). Por ejemplo,
   `apply-commercial-conditions` tiene una tabla de cuerpos inválidos y otra de precedencia, y
   `purchase-order`, 13 cuerpos inválidos.
3. **El límite de 5 `describe` × 5 `it` no se cumple**, y `it.each` lo esquiva: `quotation-guards` no tiene
   ningún `it` y ejecuta 31 tests; `list-quotation-requests`, 46; `categories` tiene 7 `describe`.
4. **Código muerto.** `supplier/api/*.api.spec.ts` (40 `it`) no se ejecuta nunca: el script `test:api` que
   nombran la documentación y el README no existe en `package.json` (A-06).
5. **Casos caros de poco valor.** `work-order.repository` repite listas de 32.767 y 70.000 ids;
   `identity-persistence` (19) prueba repositorios sin HTTP, fuera de la excepción documentada.

## 3. Criterio para decidir qué queda

| Comportamiento | Integración | Otro nivel |
| --- | --- | --- |
| Éxito de un endpoint: forma exacta y lo guardado | 1 o 2 por endpoint | |
| 400 de forma del cuerpo o de la query | 1 por endpoint, el más significativo | spec del DTO |
| Regla de negocio | 1 por `code`, solo si depende del estado de la base | entidad, VO o caso de uso |
| 404 | 1 por recurso | |
| 401 | ninguno por suite | inventario central de rutas |
| 403 | ninguno por suite | tabla central ruta → roles (1 test por ruta) |
| Id de ruta inválido, precedencia entre errores | 1 representativo en todo el backend o por recurso | |
| Restricciones, transacciones y concurrencia | sí, siempre | |
| Comparar la base antes y después | en el rechazo representativo de cada escritura | |

**Regla de oro:** no se borra un test sin citar dónde queda cubierto. Si no está cubierto (hoy
`apply-commercial-conditions` no tiene spec de DTO), primero se escribe el unitario.

## 4. Pasos

Cada paso se aprueba por separado.

| # | Paso | Archivos | Cómo se verifica |
| --- | --- | --- | --- |
| 1 | Que la corrida no se cuelgue: buscar la causa del timeout; `forceExit` como red; límite de tiempo **dentro** del contenedor | `jest-integration*.config.ts`, `scripts/verificar.mjs`, lo que señale la causa | 3 corridas completas en verde; un cuelgue forzado termina solo |
| 2 | Paralelismo: un PostgreSQL, una base por worker clonada de una plantilla, suites repartidas en N entradas | `global-setup.ts`, nuevo setup por worker, `int-all.entry.spec.ts`, las dos configs | 998 en verde con 1, 2, 3 y 4 workers; tabla de tiempo y memoria para elegir el valor por defecto |
| 3 | Reglas y control automático de presupuesto | ver §6 | las pruebas del harness; una suite excedida a propósito falla |
| 4 | Proveedores: unir en `suppliers.int.spec.ts` y borrar `api/` y `jest-api.config.ts` (cierra A-06) | `test/modules/supplier/**` | `verificar.mjs` |
| 5 | Autorización central: tabla ruta → roles para todas las rutas protegidas; después, borrar los 401 y 403 de cada suite | `authorization.int.spec.ts` y las suites | una ruta sin fila hace fallar el test; `verificar.mjs` |
| 6a | 400 de `quoting`: completar specs de DTO y dejar uno por endpoint | specs de DTO y suites de `quoting` | tabla «test borrado → dónde queda cubierto» |
| 6b | Lo mismo en el resto de los subsistemas | idem | idem |
| 7 | Precedencia, ids de ruta, listas grandes, persistencia directa | `quotation-guards`, `work-order.repository`, `identity-persistence` | idem |
| 8 | Opcional, según medición: transpilar sin chequear tipos (ya lo hace `tsc` en `verificar.mjs`) y PostgreSQL en memoria (`tmpfs`, `fsync=off`) | configs, `global-setup.ts` | antes y después; si no mejora, no entra |
| 9 | CI con 2 workers y documentación al día | `ci.yaml`, `docs/testing/pruebas-backend.md`, `backend/test/README.md` | CI del PR |

Los pasos 3 a 7 pueden cambiar de cantidad exacta de tests; el paso 2 no borra ninguno.

## 5. Paralelismo: por qué una base por worker

No conviene tener varios workers sobre una misma base: cada suite hace `deleteMany()` de tablas enteras y se
pisarían. La propuesta es **1 contenedor de PostgreSQL, N bases y N workers, uno por base**:

- `global-setup` migra y siembra una base plantilla y la clona con `CREATE DATABASE … TEMPLATE` (no repite
  migraciones).
- Cada worker arma su `DATABASE_URL` con `JEST_WORKER_ID`.
- Se reparten las suites en N archivos de entrada, para que cada worker cargue el grafo de la app una sola
  vez, como hoy.
- Variable `INT_WORKERS`, **3 por defecto** (propuesta a confirmar midiendo) y tope de 4. Cada worker suma
  cerca de 0,8 GB.

| Escenario | Duración (estimada, sin medir) |
| --- | --- |
| Hoy, corrida sana | 3 min |
| Con 3 workers | 1 a 1,5 min |
| Con 3 workers y el recorte | alrededor de 1 min |

## 6. Harness: reglas para que no vuelva a crecer

**Recomendación: no crear todavía un subagente planificador de tests.** El plan de tests ya existe
(`tests.md`, lo escribe el agente principal y lo aprobás vos) y `autor-tests` solo escribe las filas `I`. Lo
que falló es que los límites son texto y nadie los mide. Otro agente suma tiempo, tokens y otra regla blanda.

En su lugar:

1. **Presupuesto mecánico.** Un script cuenta los tests **ejecutados** (cada fila de `it.each` cuenta) del
   reporte de Jest. Tope propuesto: 15 por archivo (la suite central de autorización queda exenta).
   `verificar.mjs` falla si se supera.
2. **Trinquete.** Las 24 suites que hoy superan el tope van a una línea base que solo puede bajar, como
   `desvios-conocidos.json`.
3. **La tabla del §3** en `rules/backend-tests.md`, y en `tests.md` una columna obligatoria «por qué
   necesita HTTP y base» para cada fila `I`.
4. **`autor-tests`**: no escribe 401/403 por suite ni más de un 400 por endpoint. **`revisor-hu`**: marca ❌
   lo que lo incumpla.
5. **Tiempo a la vista:** `verificar.mjs` informa la duración de integración y las 5 suites más lentas.

Si después de dos o tres HU el `tests.md` sigue inflado, se evalúa el subagente.

Archivos: `scripts/verificar.mjs`, script y línea base nuevos, `.claude/rules/backend-tests.md`,
`.claude/agents/{autor-tests,revisor-hu}.md`, plantilla `tests.md`.

## 7. Riesgos

- El paralelismo puede destapar más intermitencias o hacer más probable el cuelgue: por eso el paso 1 va
  antes.
- `forceExit` puede tapar recursos sin cerrar: es una red, no reemplaza el arreglo de la causa.
- Recortar puede quitar cobertura real: lo controla la tabla de reemplazo de los pasos 6 y 7.
- Las reglas nuevas cambian lo que dicen hoy el README y la guía («cada endpoint suma un 401 y un 403»).

## 8. Lo que no se va a hacer

- No se cambia código de producción, salvo que la causa del cuelgue esté ahí (se avisa antes).
- No se instalan dependencias ni se toca el esquema.
- No se tocan los unitarios existentes ni el frontend.
