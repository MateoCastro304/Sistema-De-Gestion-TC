# Escenarios — HU-58 Fix de fábricas: código, condición de pago, baja en cascada y reactivación (CU-58 a CU-61, más baja de encargados)

Escrito por: analista-spec · 2026-12-07
HU: `docs/dominio/historias-de-usuario/sprint3/fix-fabricas-codigo-condicion-de-pago-y-baja.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

> Qué se tiene que cumplir. Alcance: backend de fábricas y lo que toca de encargados.
> Abreviaturas: FIX = HU del fix (escenario n); C = contrato (línea; el contrato se actualizó el 2026-12-07 y las líneas citadas de §3.9 y §3.10 pueden haberse corrido); ERP = Encargado de Recepción; EC = Encargado de Cotización.
> **DEC n** = decisión del desarrollador (mensaje del 2026-12-07, punto n; DEC 2 incluye la corrección posterior: el motivo de la baja de la fábrica es opcional; DEC 5 incluye la corrección posterior: la baja individual de encargado es `DELETE /factories/{factoryId}/managers/{managerId}`). Prevalece sobre las fuentes donde las contradice; cada contradicción figura en "Decisiones que cambian la fuente". Los documentos normativos se actualizan en un paso propio.
> **[mío]** = valor decidido razonablemente por el analista porque la decisión no lo fija; está repetido en Dudas para confirmación.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU (fix) | `fix-fabricas-…md` 18-155 | escenarios 1-17, tabla "Datos de la fábrica", fuera de alcance |
| HU-58, 59, 60, 61 | `hu-58…`, `hu-59…`, `hu-60…`, `hu-61…` | contrastadas; HU-61 esc. 1 (motivo), 2 (bloqueo), 3 (OT entregadas), 4 (reactivación) |
| HU-04 | `hu-04-…md` esc. 1 y 2 | baja de encargado y baja masiva |
| Caso de uso | `04-actores-y-casos-de-uso.md` 56-59 | CU-58..61, actor ERP |
| Reglas de negocio | `02-reglas-de-negocio.md` RN01 (25-34), RN02 (36-42) | código 3 caracteres, único, no se modifica ni reutiliza; baja de encargados con la fábrica; condición de pago |
| Máquina de estados | `06-maquinas-de-estado.md` 28-36 (estados de cotización) | `Borrador` y `Cotizado` no finales; `Vencido`, `Adjudicado`, `AdjudicadoParcial` finales. No define estados de fábrica ni de encargado |
| Permisos | `07-matriz-rbac.md` 26, `Matriz de permisos.md` 24-31 | CU-58..61 solo ERP |
| Contrato | `API_CONTRACT_SPRINT_3.md` §3.9, §3.10 (`DELETE …/managers/{managerId}` `:3290-3303`; "Reactivación de encargados" `:3307-3314`), tabla de endpoints `:117-119`, D-67, D-68, D-69, D-79, D-81, `:5949` | campos, restricciones, efectos, respuestas |
| Inconsistencias | `inconsistencias-documentales.md` DOC-17, DOC-18 | ya registradas |

## Decisiones que cambian la fuente

| # | Decisión | Fuente que contradice |
| --- | --- | --- |
| a | DEC 1: EC lee fábricas y `GET /managers`; escritura solo ERP | `07-matriz-rbac.md:26`, `Matriz de permisos.md:28-31` y `04-actores-y-casos-de-uso.md:58` (CU-60 actor ERP) dan CU-58..61 solo a ERP. El contrato (D-67) ya coincide con la decisión |
| b | DEC 2: la baja de fábrica es `DELETE /factories/{factoryId}`, 204, con cuerpo opcional `{reason}` (el cuerpo entero puede omitirse) | Documentación normativa de dominio: fix `:155` (motivo fuera de alcance); HU-61 esc. 1 (`:16`, "indica el motivo", sin decir que sea opcional). El contrato ya la refleja (`:5949`) |
| c | DEC 2: se registran siempre fecha y responsable de la baja, y el motivo si llega | fix `:155` (motivo fuera de alcance) |
| d | DEC 3: la baja de fábrica se rechaza con 409 si hay cotizaciones no finales | fix `:155` ("bloquear la baja por cotizaciones… fuera de alcance"). HU-61 esc. 2 coincide |
| e | DEC 4: la cascada guarda en cada encargado fecha, responsable y motivo fijo "fábrica dada de baja", independiente del motivo de la fábrica | HU-04 esc. 2 (solo "da de baja lógicamente") |
| f | DEC 5: se elimina `POST …/managers/{id}/restore` (no hay reactivación individual) | fix esc. 14 (`:117`, "un encargado dado de baja de una fábrica activa sí se puede reactivar"); HU-04 no la menciona. El contrato ya la elimina (`:3307-3314`) |
| g | DEC 6: `POST /factories` con CUIT de fábrica dada de baja la reactiva (200) | fix `:153` ("sin reactivación") y `:155`; fix esc. 6 (`:59`: el CUIT no puede coincidir "aunque esté dada de baja"); HU-61 esc. 4 (reactivación con "Reactivar") coincide en el fin, no en el medio |
| h | DEC 6: nombre único solo entre activas; la reactivación lo respeta | fix no menciona unicidad de nombre |
| i | DEC 7.3: CUIT con dígito verificador inválido da el mensaje de formato | C `:2912` exige verificador; `:2946` solo define el mensaje de formato |
| j | DEC 5 (corregida): la baja individual de encargado es `DELETE /factories/{factoryId}/managers/{managerId}`, 204, cuerpo opcional `{reason}` (hasta 255 caracteres); `PATCH …/deactivate` deja de existir (404). Se registran fecha, motivo y responsable | HU-04 esc. 1 (no define ruta ni motivo); CU-04 "Registrar Baja de Cliente" (`04-actores-y-casos-de-uso.md:51`). El contrato ya lo refleja (`:3290-3303`, `:119`) |

## Fuera de alcance de este paso

- Bloqueo de la baja por órdenes de trabajo en estado no final (HU-61 esc. 2, parte de OT): las OT no existen todavía.
- HU-61 esc. 3 (OT entregadas pendientes de facturación): advertencia y confirmación explícita.
- Alta de rubros desde la fábrica ("+ Nuevo rubro", HU-58 esc. 4).
- Textos de pantalla del prototipo (confirmaciones, avisos).

## Escenarios

### POST /factories (CU-58): alta

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | FIX esc. 1, C 2917 | ERP; rubro activo; no hay fábrica con ese CUIT | POST `legalName` "Metalúrgica San Justo", `code` "msj", `categoryId`, `paymentTerms` "30 días fecha factura", sin `cuit` ni `address` | queda activa, código en mayúsculas, sin CUIT ni dirección, sin encargados | `201` con `code:"MSJ"`, `cuit:null`, `address:null`, `active:true`, `activeManagerCount:0`, `id` y `categoryId` como texto |
| 2 | C 2898-2935 | ERP | POST con `cuit` "30-71555999-4" | el CUIT se devuelve sin guiones | `201` con `cuit:"30715559994"` |
| 3 | FIX esc. 2, C 2945 | ERP | `code` "OX" | no registra | `400 VALIDATION_ERROR`, `details` `[{field:"code", message:"Formato inválido: el código tiene exactamente 3 caracteres, letras, números o ambos (por ejemplo, OXY, 123 o A1B)"}]` |
| 4 | FIX esc. 2 | ERP | `code` "OXYC" | ídem | `400`, igual que 3 |
| 5 | FIX esc. 2 | ERP | `code` "O-X" | ídem | `400`, igual que 3 |
| 6 | FIX esc. 3, C 2944 | ERP | sin `code` | no registra | `400`, `details` `[{field:"code", message:"El código es obligatorio"}]` |
| 7 | FIX esc. 3, DEC 7.6 | ERP | `code` `""` y `code` `"   "` | no registra | `400`, igual que 6 |
| 8 | FIX esc. 4, RN01 | existe OXY activa | `code` "oxy" | no distingue mayúsculas | `409 FACTORY_CODE_TAKEN`, `details` `[{field:"code", message:"El código ya está en uso"}]` |
| 9 | FIX esc. 5, RN01 | existe TDV dada de baja, sin CUIT (o con otro CUIT que el del cuerpo) | `code` "TDV" | el código no se reutiliza | `409 FACTORY_CODE_TAKEN`, igual que 8 |
| 10 | FIX esc. 6 | ERP | sin `cuit` | registra | `201` con `cuit:null` |
| 11 | FIX esc. 6, C 2946 | ERP | `cuit` con otro formato | no registra | `400`, `details` `[{field:"cuit", message:"El formato debe ser XX-XXXXXXXX-X"}]` |
| 12 | C 2912, HU-58 esc. 3, DEC 7.3 | ERP | `cuit` con formato correcto y dígito verificador inválido | no registra | `400`, igual que 11 |
| 13 | FIX esc. 6, C 2968 | existe fábrica ACTIVA con ese CUIT | POST con el mismo CUIT | no registra | `409 FACTORY_CUIT_TAKEN`, `details` en `cuit`, mensaje "Ya existe una fábrica registrada con ese CUIT XX-XXXXXXXX-X." |
| 14 | C 2943 | ERP | sin `legalName` | no registra | `400`, `details` `[{field:"legalName", message:"Ingresá el nombre de la fábrica"}]` |
| 15 | C 2910 | ERP | `legalName` de más de 100 caracteres | no registra | `400 VALIDATION_ERROR` en `legalName` (mensaje no definido) |
| 16 | C 2910, DEC 7.4 | existe fábrica activa con ese nombre | POST con el mismo `legalName` (CUIT y código libres) | no registra | `409 FACTORY_NAME_TAKEN`, `details` con `field:"legalName"` (mensaje no definido) |
| 17 | C 2910, DEC 7.4 | existe fábrica dada de baja con ese nombre, con otro CUIT o sin CUIT | POST con el mismo `legalName` | el nombre solo es único entre activas | `201` |
| 18 | C 2947 | ERP | sin `categoryId` | no registra | `400`, `details` `[{field:"categoryId", message:"Elegí el rubro"}]` |
| 19 | C 2913, DEC 7.5 | ERP | `categoryId` de rubro inactivo o inexistente | no registra | `400 VALIDATION_ERROR`, `details` sobre `categoryId` (mensaje no definido) |
| 20 | C 2914 | ERP | `address` de más de 200 caracteres | no registra | `400 VALIDATION_ERROR` en `address` |
| 21 | C 2915 | ERP | `paymentTerms` de más de 200 caracteres | no registra | `400 VALIDATION_ERROR` en `paymentTerms` |
| 22 | C 2915, RN02 | ERP | sin `paymentTerms` | registra | `201` con `paymentTerms:null` |
| 23 | DEC 7.14 | ERP | cuerpo válido con campos desconocidos (por ejemplo `id`, `active`) | se ignoran | `201`, la fábrica ignora esos valores |
| 24 | C 2857, matriz | sesión de EC, JT, ER, AT o AS | POST | | `403 FORBIDDEN` |
| 25 | C 2949 | sin sesión | POST | | `401 UNAUTHENTICATED` |

### POST /factories: reactivación automática (DEC 6)

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 26 | DEC 6 | fábrica TDV dada de baja, CUIT 30715559994, rubro y datos viejos | ERP: POST con ese CUIT, `code` "TDV", `legalName`, `categoryId`, `address` y `paymentTerms` nuevos | no se crea otra fábrica: la misma `id` queda `active:true` con los datos del cuerpo y su código | `200` (no 201) con la fábrica reactivada, misma `id`, `code:"TDV"` |
| 27 | DEC 6 | ídem | `code` en otra capitalización ("tdv") | es el mismo código | `200` |
| 28 | DEC 6 | ídem | `code` distinto del de la fábrica de baja (aunque esté libre) | no reactiva ni crea | `409 FACTORY_CODE_TAKEN`; la fábrica sigue dada de baja |
| 29 | DEC 6, FIX esc. 3 | ídem | sin `code` | validación del cuerpo previa | `400`, igual que 6 |
| 30 | DEC 6 | EDASA dada de baja en cascada con Laura y Sofía (misma fecha de baja, motivo "fábrica dada de baja") y Carlos dado de baja antes por separado | POST con el CUIT de EDASA | se reactivan solo Laura y Sofía, en la misma transacción | `200` con `activeManagerCount:2`; Carlos sigue `isActive:false` |
| 31 | DEC 6 | encargado con motivo "fábrica dada de baja" pero con fecha de baja distinta a la de la baja vigente de la fábrica (de una baja anterior) | POST de reactivación | no se reactiva | el encargado sigue inactivo |
| 32 | DEC 6 | encargado dado de baja individualmente (`DELETE` del encargado), con cualquier motivo | POST de reactivación | sigue inactivo | `200`; el encargado sigue `isActive:false` |
| 33 | DEC 6, DEC 4 | falla la reactivación de un encargado | POST de reactivación | no cambia nada | la fábrica sigue dada de baja y los encargados no cambian (forma del error no definida) |
| 34 | DEC 6, DEC 7.4 | fábrica dada de baja y otra fábrica ACTIVA con el mismo `legalName` del cuerpo | POST con el CUIT de la de baja | el nombre es único entre activas | `409 FACTORY_NAME_TAKEN`; no reactiva |
| 35 | DEC 6, DEC 7.5 | fábrica dada de baja | POST con CUIT coincidente y `categoryId` inactivo o inexistente | no reactiva | `400 VALIDATION_ERROR` sobre `categoryId` |
| 36 | DEC 6, C 2968 | CUIT coincide con fábrica ACTIVA | POST | no reactiva ni crea | `409 FACTORY_CUIT_TAKEN` (igual que 13) |
| 37 | DEC 6 | fábrica dada de baja SIN CUIT | POST con otro código y sin CUIT | nunca se reactiva: se crea una nueva | `201` con `id` distinta; la de baja sigue dada de baja |
| 38 | DEC 6 | fábrica dada de baja sin CUIT | POST sin CUIT con el código de esa fábrica | | `409 FACTORY_CODE_TAKEN` |
| 39 | DEC 6 | fábrica dada de baja con CUIT | POST con otro CUIT y con el código de esa fábrica | no coincide el CUIT: no reactiva | `409 FACTORY_CODE_TAKEN` |
| 40 | DEC 1, DEC 6 | sesión de EC, JT, ER, AT o AS; sin sesión | POST de reactivación | | `403 FORBIDDEN`; `401 UNAUTHENTICATED` |

### GET /factories (CU-60)

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 41 | FIX esc. 16, C 2975 | fábricas activas y dadas de baja | GET sin parámetros | solo activas, ordenadas por nombre, con `legalName`, `code`, `cuit`, `categoryId`, `activeManagerCount`; `total` = cantidad de activas | `200 {items,total,page,limit}` con `page:1`, `limit:20` |
| 42 | FIX esc. 16 | ídem | `includeInactive=true` | incluye dadas de baja con `active:false` | `200` |
| 43 | FIX esc. 16, C 2983 | fábricas con nombre, código y CUIT | `search` por nombre, por código y por CUIT, otra capitalización y sin acentos | filtra | `200` con las coincidentes |
| 44 | DEC 7.10 | fábrica con CUIT 30715559994 | `search` "30-71555999-4" y "30715559994" | acepta con o sin guiones | `200` con la misma fábrica en ambos |
| 45 | FIX esc. 16, HU-60 esc. 1 | fábricas de varios rubros | `categoryId` | solo las de ese rubro | `200` |
| 46 | DEC 7.12 | ERP | `categoryId` inexistente | | `200`, `items:[]`, `total:0` |
| 47 | C 2989-2993 | ídem | `limit=1` sin filtros | `total` es la cantidad de activas | `200`, un ítem, `total` = activas |
| 48 | C 2981-2982 | ídem | `page` y `limit` explícitos | pagina | `200` con `page` y `limit` pedidos |
| 49 | C 2981-2982, 3002 | ERP | `page=0`, `limit=0` o `limit=101` | | `400 VALIDATION_ERROR` |
| 50 | C 2983 | ERP | `search` de más de 120 caracteres | | `400 VALIDATION_ERROR` |
| 51 | C 2985 | ERP | `includeInactive=abc` | | `400 VALIDATION_ERROR` |
| 52 | FIX esc. 16, C 2882 | fábrica con 2 encargados activos y 1 inactivo | GET | `activeManagerCount` cuenta solo activos | `200`, `activeManagerCount:2` |
| 53 | FIX esc. 15 | fábrica dada de baja | GET sin `includeInactive` | no aparece | `200` sin ella |
| 54 | DEC 1, D-67 | sesión de EC; sesión de ERP | GET | | `200` |
| 55 | HU-60 esc. 3, C 3002 | sesión de JT, ER, AT o AS | GET | | `403 FORBIDDEN` |
| 56 | C 3002 | sin sesión | GET | | `401 UNAUTHENTICATED` |

### GET /factories/{factoryId}

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 57 | C 3015 | fábrica activa | GET por id (ERP y EC) | | `200` fábrica |
| 58 | FIX esc. 13, C 3008 | fábrica dada de baja | GET por id | se devuelve igual | `200` con `active:false` |
| 59 | FIX esc. 9, C 2880 | fábrica sin condición de pago | GET | | `200` con `paymentTerms:null` |
| 60 | C 3016 | id inexistente | GET | | `404 FACTORY_NOT_FOUND` |
| 61 | C 3015 | id no numérico | GET | | `400 INVALID_PATH_PARAMETER` |
| 62 | HU-60 esc. 3 | sesión de JT, ER, AT o AS | GET | | `403 FORBIDDEN` |
| 63 | C 3016 | sin sesión | GET | | `401 UNAUTHENTICATED` |

### PATCH /factories/{factoryId} (CU-59)

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 64 | FIX esc. 7, C 3026 | fábrica activa | PATCH con `legalName`, `categoryId` y `address` | modifica; el código no cambia | `200` fábrica modificada |
| 65 | FIX esc. 8 | `paymentTerms` "Cheque a 60 días" | PATCH `paymentTerms:"Transferencia a 30 días"` | queda la nueva | `200` con la condición nueva |
| 66 | FIX esc. 8 | cotización con condición de pago ya registrada | PATCH de la condición de la fábrica | la cotización conserva la suya | la cotización no cambia |
| 67 | FIX esc. 6-7, C 3027 | fábrica sin CUIT | PATCH con `cuit` válido | CUIT modificable | `200` con CUIT sin guiones |
| 68 | C 3027 | fábrica con CUIT | PATCH `cuit:null` | lo borra | `200` con `cuit:null` |
| 69 | FIX esc. 7, RN01, DEC 7.7 | fábrica activa | PATCH con `code` (cualquier valor) | no se modifica | `400 VALIDATION_ERROR`, `details` `[{field:"code", message:"El código no se puede modificar"}]` |
| 70 | C 3028, DEC 7.7 | fábrica activa | PATCH con cuerpo vacío | | `400 VALIDATION_ERROR` (`field` y `message` no definidos) |
| 71 | C 3026 | fábrica activa | PATCH con CUIT de otro formato o verificador inválido | restricciones del alta | `400`, `details` `[{field:"cuit", message:"El formato debe ser XX-XXXXXXXX-X"}]` |
| 72 | C 3026 | fábrica activa | PATCH con nombre vacío o de más de 100, dirección o condición de pago de más de 200, o rubro inactivo/inexistente | restricciones del alta | `400 VALIDATION_ERROR` en el campo |
| 73 | C 3042, D-81 | otra fábrica (activa o dada de baja) tiene ese CUIT | PATCH con ese `cuit` | | `409 FACTORY_CUIT_TAKEN` con `details` |
| 74 | C 3042, DEC 7.4 | otra fábrica ACTIVA tiene ese nombre | PATCH con ese `legalName` | | `409 FACTORY_NAME_TAKEN`, `details` con `field:"legalName"` |
| 75 | DEC 7.4 | otra fábrica DADA DE BAJA tiene ese nombre | PATCH con ese `legalName` | permitido | `200` |
| 76 | FIX esc. 13, C 3043 | fábrica dada de baja | PATCH | no se modifica | `409 FACTORY_INACTIVE` |
| 77 | DEC 7.8 | fábrica dada de baja | PATCH con cuerpo inválido | orden: 404, `FACTORY_INACTIVE`, 400, 409 de unicidad | `409 FACTORY_INACTIVE` |
| 78 | DEC 7.8 | fábrica activa | PATCH con cuerpo inválido y además nombre repetido | el 400 va antes que el 409 de unicidad | `400 VALIDATION_ERROR` |
| 79 | C 3040 | id inexistente | PATCH | | `404 FACTORY_NOT_FOUND` |
| 80 | C 3036 | id no numérico | PATCH | | `400 INVALID_PATH_PARAMETER` |
| 81 | C 3038 | sesión de EC, JT, ER, AT o AS | PATCH | | `403 FORBIDDEN` |
| 82 | C 3038 | sin sesión | PATCH | | `401 UNAUTHENTICATED` |

### DELETE /factories/{factoryId}: baja (CU-61, DEC 2, 3, 4)

La ruta reemplaza a `PATCH /factories/{id}/deactivate`. Cuerpo opcional `{ "reason": string }` (el cuerpo entero puede omitirse); `reason`, si llega, hasta 255 caracteres [mío]. Fecha y responsable se registran siempre.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 83 | FIX esc. 11, DEC 2, HU-61 esc. 1 | fábrica activa sin encargados activos ni cotizaciones no finales | ERP: DELETE con `reason` "Dejó de operar" | queda `active:false` (baja lógica, el registro se conserva); se registran fecha, motivo y usuario autenticado | `204` sin cuerpo; GET por id devuelve `active:false` |
| 84 | FIX esc. 10, HU-04 esc. 2, RN01, DEC 4 | EDASA con Laura y Sofía activas y Carlos ya dado de baja individualmente | DELETE (con o sin `reason`) | fábrica y Laura y Sofía quedan de baja en una transacción, con la misma fecha y el mismo responsable; el motivo de cada encargado es el fijo "fábrica dada de baja", distinto del `reason` de la fábrica | `204` |
| 85 | DEC 4 | ídem | DELETE | Carlos conserva su fecha, motivo y responsable de baja propios | los datos de baja de Carlos no cambian |
| 86 | DEC 4, HU-04 esc. 2 | el cambio de un encargado falla | DELETE | no se da de baja nada | la fábrica y los encargados no cambian (forma del error no definida) |
| 87 | DEC 2 (corregida) | fábrica activa sin bloqueos | ERP: DELETE sin cuerpo | se da de baja sin motivo; fecha y responsable se registran | `204`; GET por id devuelve `active:false` |
| 88 | DEC 2 (corregida) | ídem | DELETE con cuerpo `{}` | ídem | `204` |
| 89 | DEC 2 [mío] | ERP | `reason` de 256 caracteres, o `reason` no texto | | `400 VALIDATION_ERROR` sobre `reason` (mensaje no definido); con 255 caracteres, `204` |
| 90 | DEC 3, HU-61 esc. 2 | fábrica con cotizaciones en `Borrador` | DELETE | rechaza; informa cuántas cotizaciones bloquean y las lista | `409` (`code` y forma de `details` no definidos); fábrica y encargados sin cambios |
| 91 | DEC 3, `06-maquinas-de-estado.md` 33 | fábrica con una cotización en `Cotizado` | DELETE | ídem | `409` ídem |
| 92 | DEC 3 | fábrica con 2 cotizaciones no finales y otras finales | DELETE | el conteo y la lista incluyen solo las no finales | `409` con 2 |
| 93 | DEC 3 | fábrica con cotizaciones solo en `Vencido`, `Adjudicado` o `AdjudicadoParcial` | DELETE | no bloquean | `204` |
| 94 | DEC 3 | cotización no final de OTRA fábrica | DELETE | no bloquea | `204` |
| 95 | DEC 3 | fábrica con encargados activos y cotización bloqueante | DELETE | no se da de baja ni la fábrica ni los encargados | `409`; encargados siguen `isActive:true` |
| 96 | RN01 | fábrica con encargados activos | DELETE | no se rechaza por encargados (`FACTORY_HAS_ACTIVE_MANAGERS` no existe) | `204` |
| 97 | FIX esc. 13 | fábrica ya dada de baja | DELETE | | `409 FACTORY_INACTIVE` |
| 98 | DEC 7.8 | fábrica dada de baja | DELETE con cuerpo inválido | `FACTORY_INACTIVE` va antes que el 400 del cuerpo | `409 FACTORY_INACTIVE` |
| 99 | DEC 7.8 [mío] | fábrica activa con cotización bloqueante | DELETE con `reason` inválido (256 caracteres) | el 400 va antes que el 409 de bloqueo | `400 VALIDATION_ERROR` |
| 100 | DEC 2 | id inexistente | DELETE | | `404 FACTORY_NOT_FOUND` |
| 101 | DEC 2 | id no numérico | DELETE | | `400 INVALID_PATH_PARAMETER` |
| 102 | DEC 1 | sesión de EC, JT, ER, AT o AS | DELETE | | `403 FORBIDDEN` |
| 103 | DEC 2 | sin sesión | DELETE | | `401 UNAUTHENTICATED` |
| 104 | FIX esc. 13, HU-04 esc. 1 | fábrica dada de baja | GET por id y `GET /managers?factoryId&includeInactive=true` | historial conservado | `200`; encargados con `isActive:false` |

### Encargados: efectos de la baja de la fábrica y baja individual (CU-01..04)

`DELETE /factories/{factoryId}/managers/{managerId}`: cuerpo opcional `{ "reason": string }` (hasta 255 caracteres, C `:3295-3297`); se registran fecha, motivo (si llega) y responsable (usuario de la sesión), que no viajan en el recurso encargado.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 105 | FIX esc. 15, C 3144 | fábrica dada de baja | POST /factories/{id}/managers | | `409 FACTORY_INACTIVE` |
| 106 | C 3141 | fábrica inexistente | POST /factories/{id}/managers | | `404 FACTORY_NOT_FOUND` |
| 107 | FIX esc. 14, C 3207 | encargado inactivo por la baja de su fábrica | GET /factories/{f}/managers/{m} | se devuelve | `200` con `isActive:false` |
| 108 | DEC 7.9 | fábrica dada de baja | PATCH /factories/{f}/managers/{m} | no se modifica | `409 FACTORY_INACTIVE` |
| 109 | HU-04 esc. 1, DEC 5 (corregida), C 3295 | encargado activo de fábrica activa | DELETE /factories/{f}/managers/{m} sin cuerpo | queda inactivo; se registran fecha y responsable (usuario autenticado), sin motivo; las solicitudes que lo referencian siguen resolviendo | `204`; GET del encargado devuelve `isActive:false` |
| 110 | DEC 5 (corregida), C 3295-3297 | ídem | DELETE con `reason` "Cambió de área"; y con `reason` de 256 caracteres [mío] | se guarda el motivo; el de 256 se rechaza | `204`; `400 VALIDATION_ERROR` sobre `reason` (mensaje no definido) |
| 111 | DEC 5, C 3302 | encargado ya inactivo (por ejemplo, el de la cascada) | DELETE | | `409 MANAGER_INACTIVE` |
| 112 | DEC 5, C 3302 | encargado inexistente en esa fábrica | DELETE | | `404 MANAGER_NOT_FOUND` |
| 113 | DEC 5, C 3301 | ids no numéricos | DELETE | | `400 INVALID_PATH_PARAMETER` |
| 114 | DEC 5, C 3302, matriz | sesión de EC, JT, ER, AT o AS | DELETE | | `403 FORBIDDEN` |
| 115 | DEC 5, C 3301 | sin sesión | DELETE | | `401 UNAUTHENTICATED` |
| 116 | DEC 5 (corregida), C 3295, 3309 | encargado activo e inactivo | `PATCH /factories/{f}/managers/{m}/deactivate` y `POST /factories/{f}/managers/{m}/restore` | las rutas ya no existen: no hay reactivación individual ni baja por `PATCH` | `404` en ambas; el encargado no cambia |

### GET /managers

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 117 | C 3163-3166 | encargados activos, inactivos y de fábricas dadas de baja | GET sin parámetros | solo activos de fábricas activas, por nombre y apellido | `200 {items,total,page,limit}`, `page:1`, `limit:20` |
| 118 | C 3105, 3192 | ídem | GET | cada ítem trae `factory` con exactamente `id`, `legalName`, `code`, `active` | `200` |
| 119 | C 3161 | ídem | `includeInactive=true` | incluye inactivos y los de fábricas dadas de baja, con `factory.active:false` | `200` |
| 120 | C 3160 | ídem | `factoryId` | solo los de esa fábrica | `200` |
| 121 | DEC 7.12 | ERP | `factoryId` inexistente | | `200`, `items:[]`, `total:0` |
| 122 | C 3173 | fábrica con encargados activos e inactivos | `factoryId` + `includeInactive=true` | trae todos | `200` |
| 123 | C 3159 | ídem | `search` por nombre, apellido, email o nombre de la fábrica, otra capitalización y sin acentos | filtra | `200` |
| 124 | FIX esc. 15, C 3174 | encargados de fábrica dada de baja | `search` y `limit=8`, sin `includeInactive` | no aparecen | `200` sin ellos |
| 125 | C 3157-3158, 3201 | ERP | `page=0`, `limit=0` o `limit=101` | | `400 VALIDATION_ERROR` |
| 126 | C 3159, 3201 | ERP | `search` de más de 120 caracteres, `includeInactive` no booleano o `factoryId` no numérico | | `400 VALIDATION_ERROR` |
| 127 | DEC 1, D-67 | sesión de ERP; sesión de EC | GET /managers | | `200` |
| 128 | C 3201 | sesión de JT, ER, AT o AS | GET /managers | | `403 FORBIDDEN` |
| 129 | C 3201 | sin sesión | GET /managers | | `401 UNAUTHENTICATED` |
| 130 | DEC 1, C 3085 | sesión de EC | resto de rutas de `/managers` (POST, PATCH, DELETE, GET por id) | | `403 FORBIDDEN` |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo) |
| --- | --- | --- | --- | --- |
| 200 / 201 / 204 | — | — | — | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{field,message}]` (mensajes en los escenarios 3-18, 69, 71) | |
| 400 | Bad Request | INVALID_PATH_PARAMETER | no definido | |
| 401 | Unauthorized | UNAUTHENTICATED | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | FACTORY_NOT_FOUND / MANAGER_NOT_FOUND | — | |
| 404 | Not Found | rutas `PATCH …/deactivate` y `POST …/restore` de encargado (ya no existen) | no definido | |
| 409 | Conflict | FACTORY_CODE_TAKEN | `[{field:"code", message:"El código ya está en uso"}]` | "El código ya está en uso" |
| 409 | Conflict | FACTORY_CUIT_TAKEN | `details` sobre `cuit` | "Ya existe una fábrica registrada con ese CUIT XX-XXXXXXXX-X." |
| 409 | Conflict | FACTORY_NAME_TAKEN | `field:"legalName"` (DEC 7.4); `message` no definido | |
| 409 | Conflict | FACTORY_INACTIVE | — | |
| 409 | Conflict | MANAGER_INACTIVE | — | |
| 409 | Conflict | bloqueo de baja por cotizaciones | no definido (cantidad y lista) | no definido |

Sobre de error (C 2957-2965): `statusCode`, `error`, `code`, `message`, `path`, `timestamp`, `details`.
`FACTORY_HAS_ACTIVE_MANAGERS` y `MANAGER_MAIL_TAKEN` por `restore` dejan de existir.

## Forma del recurso de éxito

Fábrica, claves ordenadas alfabéticamente: `[active, activeManagerCount, address, categoryId, code, cuit, id, legalName, paymentTerms]`. `id` y `categoryId` como texto (D-79); `cuit` 11 dígitos sin guiones o `null`. La reactivación (200) devuelve el mismo recurso.
Encargado: `[factoryId, firstName, id, isActive, lastName, mail, phone]` más `factory: {active, code, id, legalName}` solo en `GET /managers`. Fecha, motivo y responsable de baja del encargado no viajan en el recurso (C `:3295-3296`).
Listados: `{ items, total, page, limit }`.

## Permisos

- Fábricas: lectura (`GET /factories`, `GET /factories/{id}`) ERP y EC; escritura (POST, incluida la reactivación, PATCH, DELETE) solo ERP.
- Encargados: todo ERP (incluido `DELETE`); `GET /managers` también EC.
- Denegados (`403 FORBIDDEN`): JT, ER, AT, AS en todo; EC en escrituras.
- Sin sesión: `401 UNAUTHENTICATED`.

## Datos fijos

- Reloj: la fecha de baja de la cascada y la de la fábrica deben ser idénticas; el reloj se fija en la prueba.
- Otros: EDASA/EDA con Laura Gómez, Sofía Herrera y Carlos Díaz; OxyCAM/OXY; Tornería Del Valle/TDV; Metalúrgica San Justo/MSJ. Estados no finales de cotización: `Borrador`, `Cotizado`. Finales: `Vencido`, `Adjudicado`, `AdjudicadoParcial`. Largo máximo de `reason`: 255 (encargado: C `:3297`; fábrica [mío]). Motivo de cascada de los encargados: "fábrica dada de baja" (valor exacto, ver duda 3).

## Dudas e inconsistencias

1. Código y forma del 409 por cotizaciones bloqueantes (DEC 3): el catálogo de errores del contrato no tiene `code` para ello; HU-61 esc. 2 (`hu-61…:26`) dice "No es posible dar de baja el cliente: tiene 1 cotización vigente y 2 órdenes de trabajo en curso" y "ofrece el listado". Falta el `code`, dónde van la cantidad y la lista (`details`) y qué campos de cada cotización se listan.
2. "Cotización vigente" frente a "no final": HU-61 `:15` dice "cotizaciones vigentes"; `06-maquinas-de-estado.md:32-33` define `Borrador` (sin plazo corriendo) y `Cotizado` (vigente). La decisión usa "no finales", que incluye `Borrador`. Se tomó `Borrador` y `Cotizado`; confirmar.
3. Valor exacto del motivo de cascada (DEC 4): la decisión dice "fábrica dada de baja" como valor fijo, pero ninguna fuente fija el texto o código exacto ni si se guarda como texto libre o constante; la reactivación lo usa para reconocer a los encargados.
4. Mensajes `details` no definidos: `reason` inválido (de fábrica 89, 99; de encargado 110), `FACTORY_NAME_TAKEN` (`legalName`, mensaje; `:2953`), `categoryId` inválido (19, 35, 72), cuerpo vacío de PATCH (70, `:3028`), `legalName`/`address`/`paymentTerms` demasiado largos (15, 20, 21).
5. `reason` opcional: no se dice qué pasa con `reason` `""` o solo espacios (¿400 o se guarda sin motivo?), en la fábrica ni en el encargado. Largo máximo de la fábrica: se tomó 255 [mío] (el del encargado sí lo fija el contrato `:3297`). No se escribió escenario para el vacío.
6. Orden de validaciones de `DELETE` de fábrica entre el 400 de `reason` y el 409 de bloqueo (escenario 99): DEC 7.8 solo fija el orden para PATCH (404, `FACTORY_INACTIVE`, 400, 409 de unicidad). Se asumió el mismo.
7. Reactivación, datos omitidos: DEC 6 dice "se actualizan sus datos con los del cuerpo", pero `address` y `paymentTerms` son opcionales (`:2914-2915`). No se dice si un campo omitido se pone en `null` o se conserva.
8. Reactivación, limpieza de la baja: no se dice si se borran fecha, motivo y responsable de baja de la fábrica y de los encargados reactivados (ni cómo distinguir una baja anterior, escenario 31). Para la fábrica tampoco se dice si esos datos aparecen en el recurso (`:2872-2882` no los trae); para el encargado el contrato dice que no viajan.
9. Reactivación con código distinto (escenario 28): la decisión pide `FACTORY_CODE_TAKEN`, y `API_CONTRACT_SPRINT_3.md:2961` dice "El código ya está en uso", pero el código del cuerpo puede estar libre; falta el mensaje apropiado. Además, `code` sigue siendo obligatorio en el cuerpo (escenario 29): confirmar.
10. Falla a medias de baja y reactivación (86, 33): no hay respuesta definida (HU-04 esc. 2 y DEC 4 solo piden atomicidad).
11. `PATCH …/deactivate` de fábrica (ruta vieja): el escenario 116 fija el `404` para las rutas viejas de encargado; para la de fábrica no hay escenario ni respuesta definida (el contrato `:5949` solo dice que "deja de existir").
