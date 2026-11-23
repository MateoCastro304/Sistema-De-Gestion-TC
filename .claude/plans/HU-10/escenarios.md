# Escenarios — HU-10 Modificar Tipo de Proceso (CU-10)

Escrito por: analista-spec · 2026-11-23
HU: `docs/dominio/historias-de-usuario/sprint2/hu-10-modificar-tipo-de-proceso.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_2.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-10-….md` l.11-73 | escenarios 1 a 9 |
| Caso de uso | `04-actores-y-casos-de-uso.md` l.82 (CU-10) | solo la fila-resumen: actor AT, "actualizar un tipo de proceso, incluida la variación de su precio hora en el tiempo". No hay flujo principal ni alternativos de CU-10 en el archivo |
| Reglas de negocio | `02-reglas-de-negocio.md` RN17 (l.201-206), RN18 (l.208-212); `03-requerimientos.md` RNF10 (l.275-280) | cotizaciones no cambian; se actualiza el USD y los pesos se mantienen; historial con usuario, fecha, valor anterior y nuevo, no editable |
| Máquina de estados | `06-maquinas-de-estado.md` | no aplica: el tipo de proceso no tiene estados (baja es CU-12, fuera del sprint, contrato l.2381) |
| Permisos | `07-matriz-rbac.md` l.30; `Matriz de permisos.md` l.9 y l.46; contrato l.2297-2323 | AT y EC permiten; JT, ERP, ER, AS denegados (D-12, D-13) |
| Contrato | `API_CONTRACT_SPRINT_2.md` §3.4 (l.1314-1365, 1664-1782, 1784-1871), §4 (l.2283-2373), §5.3 (l.2503-2528); D-29, D-31, D-32, D-33, D-34, D-35, D-42, D-52 | endpoint, campos, efectos, errores |
| Inconsistencias | `docs/seguimiento/inconsistencias-documentales.md` | sin entradas sobre HU-10 ni tipos de proceso |

## Escenarios

Rutas: `PATCH /api/process-types/{processTypeId}` (PATCH) y `GET /api/process-types/{processTypeId}/history` (HIST).
Estado inicial de referencia: tipo `1` "Mecanizado Torno Manual", ARS 1557, USD 1.13, exchangeRate 1377.88.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; contrato l.1679-1687 | tipo 1, usuario AT | PATCH `{hourlyRateUsd:1.12, exchangeRate:1390}` | guarda USD 1.12 y rate 1390; ARS sigue 1557 (RN18); agrega 1 registro al historial (anterior 1.13, nuevo 1.12, rate 1390, usuario de la sesión, fecha y hora); `updatedAt` = momento del cambio | `200` recurso con `hourlyRateArs` 1557, `hourlyRateUsd` 1.12, `exchangeRate` 1390 |
| 2 | HU esc. 2; contrato l.1699-1704 | tipo 1 | PATCH `{hourlyRateArs:…, hourlyRateUsd:…, exchangeRate:…}` con ARS distinto | guarda los dos precios y el rate tal como llegan (D-29); agrega 1 registro (un solo registro aunque cambien los dos precios) | `200` recurso |
| 3 | HU esc. 2; contrato l.1693-1695 | tipo 1 | PATCH solo `hourlyRateArs` (nuevo) + `exchangeRate`, sin `hourlyRateUsd` | cambia ARS; se registra el cambio de precio | `200` recurso (el cuerpo con USD faltante no está especificado, ver duda 3) |
| 4 | HU esc. 2 | PATCH exitoso de precio | GET `/process-types/1` | el catálogo expone el valor nuevo desde ese momento | `200` con los valores nuevos |
| 5 | HU esc. 3; RN17; contrato l.1364 | existen cotizaciones con procesos de ese tipo | PATCH de precio | las cotizaciones conservan su costo hora | `200`. Las cotizaciones no existen en este sprint (CU-14 es posterior): no verificable en API hoy |
| 6 | HU esc. 4; contrato l.1786-1836 | tipo con varios cambios de precio | HIST | items ordenados del más reciente al más antiguo, sin paginar, sin parámetros de consulta; cada item con `id`, `changedAt`, `changedBy{id,username}`, `exchangeRate`, `previousValueUsd`, `newValueUsd` | `200 { items:[…] }` |
| 7 | HU esc. 4; contrato l.1854 | tipo sin cambios de precio (recién creado) | HIST | lista vacía | `200 { items: [] }` |
| 8 | HU esc. 4; RNF10; contrato l.1790 | cualquier rol | intento de POST, PUT, PATCH o DELETE sobre `/process-types/{id}/history` | no existe endpoint de escritura sobre el historial | status no especificado (ver duda 6) |
| 9 | RNF10; contrato l.1701-1703 | PATCH de precio hecho por el usuario X | HIST | `changedBy` es el usuario de la sesión que hizo el PATCH | `200`, `changedBy.id` y `changedBy.username` del usuario X |
| 10 | D-52; contrato l.1351-1353 | tras un PATCH de precio | GET del recurso e HIST | `exchangeRate` del recurso = `exchangeRate` del registro más reciente del historial | `200` |
| 11 | HU esc. 5; D-34; contrato l.1779 | existe otro tipo "Mecanizado Torno CNC" | PATCH `{name:"Mecanizado Torno CNC"}` sobre tipo 1 | no modifica nada | `409 PROCESS_TYPE_NAME_TAKEN`, `details:[{field:"name", message:"Ya existe un tipo de proceso con ese nombre"}]` |
| 12 | D-34; contrato l.1355-1357, 2358-2370 | existe "Mecanizado Torno CNC" | PATCH con `name` " mecanizado  TORNO cnc " o con acentos distintos | igual que el escenario 11 (se ignoran mayúsculas, acentos y espacios repetidos) | `409 PROCESS_TYPE_NAME_TAKEN`, `details` en `name` |
| 13 | HU esc. 5 ("otro"); contrato l.1780 | tipo 1 "Mecanizado Torno Manual" | PATCH `{name:"mecanizado torno manual"}` (cambia solo la grafía del propio nombre) | no es conflicto: el nombre es de él mismo | `200` (derivado de "otro tipo de proceso") |
| 14 | HU esc. 5; D-35; contrato l.1389-1390 | tipo 1 | PATCH con `hourlyRateArs` o `hourlyRateUsd` en 0, negativo, con más de 2 decimales o no numérico (con `exchangeRate` válido) | no modifica nada ni agrega historial | `400 VALIDATION_ERROR`, `details` con `field` = `hourlyRateArs` / `hourlyRateUsd` |
| 15 | HU esc. 5; contrato l.1391, 1755-1758 | tipo 1 | PATCH con `exchangeRate` 0, negativo, con más de 2 decimales o no numérico | no modifica nada | `400 VALIDATION_ERROR`, `details:[{field:"exchangeRate", message:"Ingresá un tipo de cambio mayor a 0, con hasta dos decimales"}]` |
| 16 | HU esc. 5 ("conserva los valores anteriores") | cualquier PATCH rechazado (400, 409) | GET del recurso e HIST | valores y `updatedAt` iguales a los previos; historial sin registros nuevos | `200` con datos previos |
| 17 | contrato l.1695 | tipo 1 | PATCH `{hourlyRateUsd:1.12}` sin `exchangeRate` | `exchangeRate` es obligatorio si llega alguno de los dos precios | `400 VALIDATION_ERROR`, `details` en `exchangeRate` (mensaje no especificado, ver duda 2) |
| 18 | contrato l.1707-1710; D-52 | tipo 1 | PATCH `{exchangeRate:1500}` o `{name:"Nuevo", exchangeRate:1500}` sin precios | `exchangeRate` se ignora: no se guarda, no genera registro; en el segundo caso se guarda el nombre | `200`, `exchangeRate` sigue 1377.88 |
| 19 | contrato l.1711 | tipo 1 | PATCH con precios y rate idénticos a los actuales más un cambio de nombre | solo el nombre cuenta como cambio: sin registro en historial | `200`, historial sin registros nuevos |
| 20 | HU esc. 6; D-31; contrato l.1713-1716 | tipo 1 | PATCH con todos los campos iguales a los actuales | no registra nada y no toca `updatedAt` | `200` con el tipo tal como estaba |
| 21 | contrato l.1762-1763 | tipo 1 | PATCH `{}` | rechaza | `400 VALIDATION_ERROR`, mensaje "Enviá al menos un campo para modificar." |
| 22 | HU esc. 8; D-32, D-33; contrato l.1705-1706, 1712 | tipo 1 | PATCH solo `name` | guarda; `updatedAt` pasa a ser el momento del cambio; sin registro en historial | `200` recurso |
| 23 | HU esc. 8; D-33 | tipo 1 | PATCH solo `description` | guarda; `updatedAt` cambia; sin registro en historial | `200` recurso |
| 24 | contrato l.1692, 2353-2354 | tipo 1 con descripción | PATCH `{description:null}` y PATCH `{description:""}` | la descripción queda `null`; sin registro en historial | `200`, `description: null` |
| 25 | contrato l.2353 | tipo 1 | PATCH `{name:"  Torno  "}` | el texto se guarda sin espacios al principio ni al final | `200`, `name:"Torno"` (los espacios repetidos internos no se mencionan) |
| 26 | contrato l.1387 (D-42) | tipo 1 | PATCH `{name:""}` o solo espacios | rechaza ("No vacío") | `400 VALIDATION_ERROR`, `details` en `name` (mensaje no especificado en PATCH) |
| 27 | contrato l.1387 (D-42) | tipo 1 | PATCH `name` de 101 caracteres | rechaza | `400 VALIDATION_ERROR`, `details` en `name` |
| 28 | contrato l.1388 (D-42) | tipo 1 | PATCH `description` de 501 caracteres | rechaza | `400 VALIDATION_ERROR`, `details` en `description` |
| 29 | contrato l.2355-2356 | tipo 1 | PATCH con un campo no declarado (p. ej. `id`, `createdAt`, `foo`) | rechaza | `400 VALIDATION_ERROR` |
| 30 | HU esc. 7; contrato l.2297-2323 | usuario con rol AT | PATCH válido | permitido | `200` |
| 31 | HU esc. 7; D-12 | usuario con rol EC (hereda de AT) | PATCH válido | permitido | `200` |
| 32 | HU esc. 7; D-13; contrato l.2311 | usuario con solo JT, ERP, ER o AS | PATCH | no modifica nada | `403 FORBIDDEN`, mensaje "No tenés permisos para realizar esta operación." |
| 33 | HU esc. 7 | usuario con varios roles, uno de ellos AT o EC | PATCH válido | suma de permisos (contrato l.2286-2287) | `200` |
| 34 | contrato l.1767 | sin token, token inválido, sesión cerrada o usuario inactivo | PATCH | rechaza | `401 UNAUTHENTICATED` |
| 35 | contrato l.1767 | access token vencido con sesión abierta | PATCH | rechaza | `401 ACCESS_TOKEN_EXPIRED` |
| 36 | contrato l.1767 | sesión expirada (inactividad o 7 días) | PATCH | rechaza | `401 SESSION_EXPIRED` |
| 37 | HU esc. 9; contrato l.1775 | no existe el tipo `99` | PATCH `/process-types/99` con cuerpo válido | no modifica nada | `404 PROCESS_TYPE_NOT_FOUND` |
| 38 | HU esc. 9; contrato l.1871 | no existe el tipo `99` | HIST `/process-types/99/history` | rechaza | `404 PROCESS_TYPE_NOT_FOUND` |
| 39 | HU esc. 9 (id no numérico); contrato l.1628, 2510 | id `abc` | PATCH `/process-types/abc` | rechaza | `400 INVALID_PATH_PARAMETER`, `details:[{field:"processTypeId", message:"Debe ser un número entero válido."}]` (la HU dice "no se encontró": ver duda 1) |
| 40 | HU esc. 9; contrato l.1859 | id `abc` | HIST `/process-types/abc/history` | rechaza | `400 INVALID_PATH_PARAMETER`, `details` igual que en 39 |
| 41 | contrato l.1863 | sin sesión válida | HIST | rechaza | `401 UNAUTHENTICATED` (también `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED`) |
| 42 | HU esc. 7; contrato l.1867, 2323 | usuario sin AT ni EC | HIST | rechaza | `403 FORBIDDEN` |
| 43 | contrato l.1688-1689; D-35 | tipo 1 | PATCH con `hourlyRateUsd:1.12` | los montos se devuelven como números JSON de hasta 2 decimales, sin error de punto flotante | `200`, `hourlyRateUsd: 1.12` |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "exchangeRate", "message": "Ingresá un tipo de cambio mayor a 0, con hasta dos decimales" }]` (ejemplo del contrato para PATCH; los demás campos usan los mensajes del alta, solo las que el contrato escribe) | "Los datos enviados no son válidos." |
| 400 | Bad Request | VALIDATION_ERROR (cuerpo `{}`) | mensaje del contrato: "Enviá al menos un campo para modificar." (campo no especificado) | "Los datos enviados no son válidos." |
| 400 | Bad Request | INVALID_PATH_PARAMETER | `[{ "field": "processTypeId", "message": "Debe ser un número entero válido." }]` | "El identificador del tipo de proceso no es válido." |
| 401 | Unauthorized | `ACCESS_TOKEN_EXPIRED` / `SESSION_EXPIRED` / `UNAUTHENTICATED` | — | |
| 403 | Forbidden | FORBIDDEN | — | "No tenés permisos para realizar esta operación." |
| 404 | Not Found | PROCESS_TYPE_NOT_FOUND | — | "No se encontró el tipo de proceso solicitado." |
| 409 | Conflict | PROCESS_TYPE_NAME_TAKEN | `[{ "field": "name", "message": "Ya existe un tipo de proceso con ese nombre" }]` | "Ya existe un tipo de proceso con ese nombre" |

Mensajes de alta que el contrato escribe (l.1434-1468) y que el PATCH comparte por "mismas restricciones": "Ingresá el nombre del tipo de proceso"; "El precio hora en pesos tiene que ser un número mayor a 0"; "El precio hora en dólares admite como máximo dos decimales". Que el PATCH los reutilice textualmente no está dicho.

## Forma del recurso de éxito

Recurso (`PATCH` 200), claves ordenadas alfabéticamente: `[createdAt, description, exchangeRate, hourlyRateArs, hourlyRateUsd, id, name, updatedAt]`

Item del historial (`HIST` 200 `{ items }`), claves ordenadas alfabéticamente: `[changedAt, changedBy, exchangeRate, id, newValueUsd, previousValueUsd]`; `changedBy`: `[id, username]`.

## Permisos

- Permitidos: `AT`, `EC` (PATCH e HIST).
- Denegados (`403 FORBIDDEN`): `JT`, `ERP`, `ER`, `AS` (sin ningún otro rol AT/EC).
- Sin sesión: `401 UNAUTHENTICATED`.

## Datos fijos

- Reloj: `updatedAt` y `changedAt` son la fecha y hora del PATCH (ISO 8601 UTC, ejemplo del contrato `2026-10-15T13:30:00.000Z`). Sin cambios, `updatedAt` no se toca.
- Tipo 1: ARS 1557, USD 1.13, exchangeRate 1377.88, descripción "Torneado convencional: cilindrado, refrentado, roscado y ranurado.".
- Escenario 1: USD 1.12, exchangeRate 1390, registro de historial con `previousValueUsd` 1.13 y `newValueUsd` 1.12.
- Los precios se guardan tal como llegan, sin recalcular (D-29).

## Dudas e inconsistencias

1. Id no numérico: la HU dice "no se encontró" — `hu-10-…md:69-72`; el contrato responde `400 INVALID_PATH_PARAMETER` — `API_CONTRACT_SPRINT_2.md:1628` y `:2510`.
2. Falta el dato de qué responde el PATCH cuando llega un precio sin `exchangeRate` (campo `details`, mensaje y status esperados): el contrato solo dice "Obligatorio si llega alguno de los dos precios" — `API_CONTRACT_SPRINT_2.md:1695`. Tampoco aclara si un precio enviado con el mismo valor actual y sin `exchangeRate` cuenta como "llega un precio".
3. Si llega solo `hourlyRateArs` (o solo `hourlyRateUsd`) con un `exchangeRate` distinto: el contrato dice que el cálculo lo hace el cliente y que se guardan los precios "tal como llegan" — `API_CONTRACT_SPRINT_2.md:1346-1349` — pero no dice si el servidor valida que ambos precios lleguen juntos ni qué pasa con el otro precio. El ejemplo `:1682-1687` envía solo USD y rate y mantiene ARS.
4. Mensajes de `details` del PATCH para `name` vacío o de más de 100 caracteres y `description` de más de 500: el contrato dice "mismas restricciones que en el alta" — `API_CONTRACT_SPRINT_2.md:1676-1677` — pero el alta solo da mensaje para `name` vacío (`:1434`); no hay texto para los límites de longitud (D-42, `:2709`). Idem para el `field` del `400` del cuerpo `{}` (`:1762-1763`).
5. `exchangeRate` inválido sin precios (se ignora por D-52, `API_CONTRACT_SPRINT_2.md:1707-1710`): no dice si igual se valida y responde `400`, o se descarta sin validar.
6. Historial inmodificable: el contrato dice que "no existe ningún endpoint de escritura" — `API_CONTRACT_SPRINT_2.md:1790-1791` — pero no fija el status ni el `code` que recibe un intento (`404 RESOURCE_NOT_FOUND` por ruta inexistente `:2519`, o `405`, que el catálogo no tiene).
7. Un cambio de precio que deja el mismo USD (por ejemplo, solo cambian los pesos y el USD recalculado coincide): el contrato exige registro si cambia "alguno de los dos precios" — `API_CONTRACT_SPRINT_2.md:1699-1700` — pero el registro guarda solo USD (`:1844-1845`), con `previousValueUsd` igual a `newValueUsd`; la HU esc. 2 (`hu-10-…md:26`) pide registro sin aclarar este caso.
8. Confidencialidad del precio hora: `07-matriz-rbac.md:80` y `:106` ubican `precioHoraBasePesos` y `precioHoraBaseUSD` en información comercial reservada para "EC, ER, ERP según su operación" (sin AT), mientras `07-matriz-rbac.md:30`, `Matriz de permisos.md:46` y el contrato `:2302` dan a AT (y EC) alta, modificación y consulta de esos precios, y D-13 (`:2680`) niega todo acceso a ER. No cambia la respuesta del PATCH, pero un lector del RNF09 no sabe si el AT ve los precios.
9. CU-10 no tiene flujo principal ni alternativos en `04-actores-y-casos-de-uso.md` (solo la fila de `:82`); los escenarios salen de la HU y el contrato, sin contraste con el CU.
10. Escenario 3 de la HU (cotizaciones no cambian, RN17) no se puede verificar contra ningún endpoint de este sprint: no existen cotizaciones en el contrato (`API_CONTRACT_SPRINT_2.md:1319-1321`, CU-14 posterior).
