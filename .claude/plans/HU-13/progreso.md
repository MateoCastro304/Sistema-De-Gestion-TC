# Progreso — HU-13 Registrar solicitud de cotización

Estado: cerrada
Plan aprobado: sí (2026-12-07)
Rama: feat/hu-13-registrar-solicitud-cotizacion
HU: `docs/dominio/historias-de-usuario/sprint3/hu-13-registrar-solicitud-de-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests de integración quedan reservados al autor-tests (hook guardia, G10).
-->

## Resumen de cierre

HU-13 cerrada **administrativamente**, con la aprobación del desarrollador del 2026-12-10 y con los pendientes y
limitaciones de abajo. El cierre **no aprueba la auditoría ni autoriza el merge**. La auditoría **no está resuelta**: el veredicto de
`revision.md` sigue en «requiere cambios», con los puntos 3 y 9 parcialmente resueltos. El cierre no resuelve ningún
pendiente.

### Implementado

- Alta, listado y detalle de solicitudes de cotización, y usuarios asignables.
- Pedido y confirmación de la subida de documentación.
- Subsistema `files`: registro, confirmación, adaptador S3 con dos contenedores y limpieza horaria.
- Permisos por rol, consultas nuevas en `customers` e `identity`, familias de errores y una migración con el índice
  único del PDF de la solicitud.

### Verificado

- `verificar.mjs` completo, corrido por el desarrollador el 2026-12-09: 1042/1042 unitarias y 535/535 de integración
  (totales de todo el backend), con el escenario 118 contra PostgreSQL.
- Auditoría independiente y segunda revisión de los puntos 3 y 9, por lectura.
- **No realizado:** ver la limpieza ejecutarse en el backend levantado ni probar contra un S3 real con el código
  actual.

### Decisiones aprobadas

- Dos contenedores en S3: subidas y definitivo.
- Cada intento de confirmación copia a su propia clave y el guardado es condicional.
- La limpieza borra físicamente lo nunca confirmado con 24 horas o más.
- `factoryId` y `managerId` como texto, `404 FACTORY_NOT_FOUND` y orden de validación propio de HU-13.
- Dependencias: `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner` y `@nestjs/schedule`.
- Reemplazo del `REQUEST_PDF` pendiente, **solo en cuanto a cuándo se permite**: sin confirmar, con la URL de subida
  vencida (más de 30 minutos) y sin contenido válido en S3 (no llegó, llegó con otro tamaño o con más de 50 MB). Un
  PDF confirmado, con la URL vigente o bien subido sigue ocupando el lugar y el pedido nuevo responde `400` en `type`.

### Sin decisión: H5

**No hay ninguna decisión aprobada sobre el orden destructivo del reemplazo.** El PDF anterior puede borrarse antes de
que se confirme el alta del nuevo, incluso si esa alta finalmente falla (error de la base u otro pedido que gana el
lugar).

El **borrado físico** del PDF reemplazado sí está aprobado (2026-12-07, revisión del paso 1). Esa aprobación, y la de
cuándo se permite reemplazar, **no incluyen** borrarlo antes de confirmar el alta del nuevo (DOC-26 f).

### Limitaciones

- El encolado de derivados está pendiente (DTC-245, condicionado al ADR de P-09): los archivos confirmados quedan en
  `PROCESSING`.
- Pueden quedar objetos huérfanos en el contenedor definitivo.
- No se probó contra un S3 real después de la corrección de concurrencia.
- La limpieza frente a una confirmación concurrente tiene solo cobertura unitaria.

### Hallazgos pendientes

- H5, sin decisión.
- H2 a H11 de `revision.md`, sin corregir (H5 incluido).
- D-79 y las diferencias de DOC-26 sin reflejar en el contrato.
- El error 500 está en inglés.
- La documentación de pruebas conserva pendientes.

### Antes del merge

- Auditar la posible duplicación del subsistema `quoting`.
- Preparar AWS: contenedores, CORS, expiración y permisos, y verificar `STORAGE_DRIVER=s3`.

Están registrados en `docs/seguimiento/pendientes-actuales.md` (A-09).

## Pasos

Plan por capa. Se quitan los pasos que no aplican; nunca se juntan dos en uno.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Errores compartidos: familias de `shared/domain/errors/` y su traducción en el filtro global (`code`, `details`) + specs | `shared/domain/errors/**`, `shared/http/filters/all-exceptions.filter.ts` | `verificar.mjs --rapido` | ✅ | sí |
| 2 | Dominio de `quoting`: entidad `QuoteRequest`, política de documentos (`DocumentPolicy`), errores + specs | `subsystems/quoting/core/domain/**` | `verificar.mjs --rapido` | ✅ | sí |
| 3 | Subsistema `files`: entidad, `FileStoragePort`, `FileRepository`, casos de uso de registro y confirmación + specs (fakes en memoria) | `subsystems/files/core/**`, `subsystems/files/infrastructure/persistence/in-memory/**` | `verificar.mjs --rapido` | ✅ | sí |
| 4 | Puertos y casos de uso de `quoting` + specs con fakes: alta, listado, detalle, asignables, pedir subida, confirmar | `subsystems/quoting/core/domain/ports/**`, `core/application/**`, `infrastructure/persistence/in-memory/**` | `verificar.mjs --rapido` | ✅ | sí |
| 5 | Casos de uso que `quoting` consume en `customers` e `identity` (`FindRequester`, `ListActiveUsersByRole`) + método de repositorio + specs | `subsystems/customers/**`, `subsystems/identity/**` (ver detalle en el plan) | `verificar.mjs --rapido` | ✅ | |
| 6 | Persistencia: repositorios Prisma de `quoting` y `files` + mappers (sin cambio de esquema) | `subsystems/quoting/infrastructure/persistence/prisma/**`, `subsystems/files/infrastructure/persistence/prisma/**` | `verificar.mjs --rapido` | ✅ | sí |
| 7 | Almacenamiento: adaptador de `FileStoragePort` (S3) y configuración. SDK de AWS aprobado | `subsystems/files/infrastructure/external/**`, `config/**`, `package.json` | `verificar.mjs --rapido` | ✅ | sí |
| 8 | HTTP y módulos: DTO, controllers, mappers de respuesta, ACL, `QuotingModule`, `FilesModule`, `AppModule` | `subsystems/quoting/infrastructure/{http,acl}/**`, `*.module.ts`, `app.module.ts` | `verificar.mjs --rapido` | ✅ | sí |
| 9 | Limpieza a las 24 h: `PurgeUnconfirmedFiles`, tarea programada, métodos de repositorio (puerto, memoria y Prisma), `@nestjs/schedule` + specs | `subsystems/files/**`, `app.module.ts`, `package.json` | `verificar.mjs --rapido` | ✅ | sí |
| 10 | Tests de integración (los escribe el autor-tests; se muestran) | `backend/test/**` | `verificar.mjs --rapido` (compilan). Integración escrita y compilada; ejecutada en el paso 11 | ✅ | sí |
| 11 | Verificación completa | — | `verificar.mjs`, corrida por el desarrollador: 1042/1042 unitarias y 535/535 de integración | ✅ | sí |
| 12 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md`, `docs/seguimiento/inconsistencias-documentales.md` | Alcance autorizado: solo los fakes en `backend/test/README.md` (`e273080`). El resto de lo previsto está en "Pendientes" | ✅ | sí |
| 13 | Revisión independiente | `revision.md` | Auditoría realizada por revisor-hu: «requiere cambios» (puntos 3 y 9) | ✅ | sí (el informe, no el cierre de la HU) |
| 13b | Correcciones documentales de la revisión | `docs/arquitectura/backend.md`, `docs/seguimiento/inconsistencias-documentales.md`, `tests.md`, `progreso.md` | relectura contra el código y el contrato | ✅ | sí |
| 13c | Segunda revisión (puntos 3 y 9) y correcciones documentales | `docs/arquitectura/backend.md`, `backend/test/README.md`, `docs/testing/pruebas-backend.md`, `docs/seguimiento/inconsistencias-documentales.md`, `progreso.md`, `revision.md` | relectura contra el código; revisor-hu | ✅ | sí |
| 14 | Cierre: `tests.md` y `progreso.md` finales, resumen | `tests.md`, `progreso.md`, `docs/seguimiento/pendientes-actuales.md` | lectura de las pruebas citadas; sin ejecutar nada | ✅ | sí (2026-12-10; cierre administrativo) |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-06 — Respuestas a las 12 dudas del analista:
  1. Orden fijo de validaciones: presencia y formato → encargado cliente y fábrica → encargado de cotización → documentación. Si coinciden varios errores, se devuelve el primero según ese orden.
  2. `factoryId` inexistente: `FACTORY_NOT_FOUND`, HTTP 422. Se diferencia del encargado cliente que no pertenece a esa fábrica.
  3. `field`/`message` específicos por campo; en los parámetros del listado, el nombre del parámetro y qué valor o formato se esperaba.
  4. `assigneeId` inexistente, inactivo o sin rol Encargado de Cotización: siempre `ASSIGNEE_NOT_AVAILABLE`, 422.
  5. Ids: criterio uniforme, preferentemente Integer en entradas y respuestas si no contradice la convención general del contrato. Verificar y corregir las inconsistencias de los ejemplos (normativo: se reporta, no se edita).
  6. `REQUEST_PDF`: un archivo registrado aunque no confirmado ocupa el límite de un PDF; no se admite un segundo mientras haya uno pendiente o confirmado.
  7. `documentCounts`: solo documentos confirmados, consistente con `documents`.
  8. `QUOTATION_REQUEST_CLOSED`: se mantiene la definición para CONCLUDED/DISMISSED; su prueba queda pendiente hasta que existan funcionalidades que alcancen esos estados.
  9. `/files`: vista previa, impresión y descarga auditada quedan en DTC-2; HU-13 solo sube y asocia documentación.
  10. Formatos: los del contrato y DOC-21/D-59; actualizar los mensajes de error para todos los formatos admitidos.
  11. Validación de archivos: según el contrato, al subir por el endpoint correspondiente; el frontend conserva datos y archivos válidos ante el rechazo de otro.
  12. Falla de subida tras el alta: NO resuelta. No asumir que la solicitud se elimina sola. Contradicción contrato↔HU: consultar al analista antes de implementar ese flujo.
  Pedido: en los puntos que cambian o aclaran el comportamiento de la HU, volver a consultar al analista antes de avanzar.
- 2026-12-06 — Segunda ronda (las numeradas refieren a las dudas del analista; reemplazan lo anterior donde choquen):
  12. Opción A. La solicitud queda registrada al completarse el alta; si falla la subida (almacenamiento o red) permanece registrada y se reintenta desde su detalle. No se elimina ni se anula. Ajustar CU-13 (Fracaso, A2, A6) para mantener consistencia con D-57 y D-87 (normativo: se propone, no se edita).
  2. `FACTORY_NOT_FOUND`: HTTP 404, según el catálogo general; reemplaza el 422 de la decisión 2 anterior. Proponer el `message`.
  5. D-79: `factoryId` y `managerId` son String en entradas y respuestas. Corregir L3362-3363 del contrato (normativo: se propone el cambio).
  3. Criterio del front (mock): `VALIDATION_ERROR` con mensajes genéricos donde el contrato no define el específico; `factoryId` ausente se señala en `managerId` con "Elegí el encargado cliente solicitante". No inventar mensajes ni incorporarlos al contrato. Registrar la inconsistencia en `docs/seguimiento/inconsistencias-documentales.md`. No hace falta proponer textos nuevos en el plan.
  10. Redactar los mensajes de formato de `REQUEST_PDF`, `PATTERN_PHOTO` y `MODEL_3D` según DOC-21, como propuesta para que el desarrollador revise antes de llevarlos al contrato.
  9. HU-13 mantiene solo subida y asociación de documentación. Consultar al analista qué ticket o subtarea cubre visualización, impresión y descarga auditada (DTC-2 es HU-13).
  1. Orden general: autenticación → autorización → validación de datos y formatos → reglas de negocio; dentro del alta, el orden específico ya definido.
  Luego: resueltas las dudas bloqueantes, avanzar con la fase B.
- 2026-12-07 — Tercera ronda:
  6. `POST /quotation-requests/{id}/documents` y `…/confirm` son de HU-13, igual que la asociación de documentos, el reintento de subidas fallidas y mantener la solicitud `PENDING` si falla una subida. DTC-245 queda con visualización, previsualización, impresión y descarga auditada.
  1. `factoryId`/`managerId` no numéricos: `400 VALIDATION_ERROR`, `field` `managerId`.
  2. `factoryId` ausente: la API real también lo señala en `managerId` (consistente con el mock del front).
  3. `details`: se comparan solo `field` y `code`; textos pendientes de definición en el contrato.
  4. `POST …/documents`: primero datos y archivos (400), luego existencia de la solicitud (404), luego estado (409 `QUOTATION_REQUEST_CLOSED`). Criterio acordado, pendiente de formalizar en el contrato (documentarlo así).
  5. Mensajes N5: provisorios para mocks y escenarios; no pasan al contrato como definitivos hasta su aprobación normativa.
  Pedido: avanzar con la fase B y presentar el plan completo antes de tocar código.
- 2026-12-07 — Revisión del plan:
  1. SDK de AWS aprobado (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`), encapsulado en el adaptador de `files`.
  2. Familias de errores en `shared/` y filtro global: aprobado; verificar que los módulos existentes conserven su comportamiento.
  3. La limpieza a las 24 h ENTRA en HU-13: `PurgeUnconfirmedFiles`, programación automática y su dependencia (`@nestjs/schedule` si corresponde). Elimina solo archivos sin confirmar de más de 24 h, registro y objeto en S3. Con sus pruebas. El escenario 46 y su cobertura deben reflejar la implementación.
  4. `quotations: []` fijo hasta CU-14: aprobado.
  Pedido: actualizar plan y tabla de pasos y presentar la versión corregida para aprobación final. No tocar código todavía.
- 2026-12-07 — Aprobación del plan, con condiciones:
  1. Borrado físico: excepción explícita a `backend.md`, SOLO para archivos nunca confirmados de más de 24 h y descartados por `FILE_SIZE_MISMATCH` (objeto en S3 y registro). No habilita borrado físico general. Autorizado a documentarla en `docs/arquitectura/backend.md`.
  2. `REQUEST_PDF` (opción b): un pedido nuevo reemplaza un PDF pendiente cuya URL firmada venció. Antes de reemplazar, verificar si el objeto anterior llegó a S3; no descartar un archivo subido correctamente. Agregar escenario y pruebas.
  3. Solicitud inexistente vs PDF duplicado: gana 404. Id de ruta inválido vs body inválido: gana la ruta. Las 24 h, como constante configurable.
  Arrancar solo con el paso 1 (`verificar.mjs --rapido`, módulos existentes sin cambios de comportamiento). No avanzar al paso 2 sin revisión.
- 2026-12-07 — Revisión del paso 1:
  1. Paso 2 aprobado.
  2. autor-tests se lanza en el paso 10.
  3. Reemplazo del `REQUEST_PDF` (resuelve las dudas 5, 7, 8, 9 y 10 de `escenarios.md`):
     - Pendiente con URL vencida, aunque tenga menos de 24 h: se reemplaza. Se AMPLÍA la excepción de borrado físico a este caso; el id anterior responde `404 FILE_NOT_FOUND`.
     - El anterior llegó a S3 con el tamaño esperado: el pedido nuevo responde `400` en `type` y se conserva; se puede confirmar. Si nunca se confirma, lo elimina la limpieza de las 24 h.
     - Llegó con otro tamaño o con más de 50 MB: se descarta y se permite el reemplazo.
     - Falla S3 al verificar o borrar: error, sin cambios de estado ni de registros; la limpieza reintenta cuando corresponda.
     - A los 30 minutos exactos la URL sigue vigente; vence al superarlos.
     Escenarios y tests antes del paso 3.
  4. `ECONNRESET`: corrección independiente; investigar la causa (no asumir que es el paralelismo). Resuelto y con la suite de integración re-verificada antes del paso 11.
  5. `.claude/rules/backend.md`: actualizar para que no contradiga `backend.md` (filtro global), sin cambiar el comportamiento de los módulos existentes.

- 2026-12-07 — Aprobación del paso 3 y respuestas a las dudas 1, 3, 11 y al escenario 112:
  1. Falla de S3: `500 INTERNAL_SERVER_ERROR`, sin código nuevo.
  2. Falla de S3 al confirmar con tamaño distinto: sin cambios de estado ni de registros.
  3. Confirmar después de 24 h: `200` si el registro existe y el archivo está en S3 con el tamaño esperado. Las 24 h son criterio de limpieza, no vencimiento de la confirmación.
  4. Segundo PDF sobre solicitud cerrada: `409`.
  Solo el paso 3, con `quoting` y `files` separados. No avanzar al paso 4 sin revisión.

- 2026-12-07 — Aprobación del paso 3 y del paso 4:
  1. Dos `REQUEST_PDF` simultáneos: la regla se garantiza ante concurrencia real; preferencia por índice único parcial. Antes de la migración, presentar el SQL exacto, columnas y condiciones, cómo contempla pendientes y confirmados, cómo maneja el repositorio el conflicto y qué recibe `quoting`. No aplicar nada; se decide antes del paso 6.
  2. `code: INTERNAL_SERVER_ERROR`: aceptado para el paso 8, verificando que los módulos existentes mantienen su comportamiento y que el campo es compatible con sus contratos.
  Solo el paso 4. No avanzar al paso 5 sin revisión.

- 2026-12-07 — Aprobación del paso 5:
  1. Consultas en `customers` e `identity`, más la búsqueda de usuario por id (muestra al asignado aunque esté de baja). Solo por casos de uso exportados y ACL.
  2. Sin el fix de fábricas: `factory.code` = `null` temporal, sin inventarlo y sin migración. `paymentTerms` desde `pay_method` si es el mismo concepto y el formato es compatible. Documentar la limitación.
  3. Índice único parcial `file_request_pdf_key` aprobado (SQL del corte del paso 4). Autorizado actualizar `cambios-bdd-sprint3.md`. Verificar antes columnas, tipos e `is_active` contra el esquema real de PostgreSQL. `P2002` → `SLOT_OCCUPIED` solo si es de este índice. La migración la genera el desarrollador en el paso 6; no ejecutar ni aplicar nada.
  4. Solo el paso 5. Al terminar: archivos, qué hace cada caso de uso, tests y verificación, cómo se resuelve el usuario de baja, cómo quedó documentado `factory.code`, y confirmar que no hubo migraciones ni paso 6.

- 2026-12-07 — Antes del paso 6: el desarrollador pide aclarar el manejo de migraciones (ramas en paralelo). No empezar el paso 6 ni aplicar nada hasta aclararlo.
  Hallazgo: `origin/develop` (ffcc658) trae el fix de fábricas (HU-58) y la tabla `status` (ADR-016), con 3 migraciones. Falta integrarlo; afecta `FindRequester`, DOC-23, la búsqueda sin acentos y los repositorios del paso 6. A la espera de decisión.

- 2026-12-07 — El desarrollador pide integrar `origin/develop`, adaptar `FindRequester` y actualizar DOC-23, sin push, sin migraciones, sin `make db-reset` y sin avanzar al paso 6. Reemplaza la limitación `factory.code` = `null` del paso 5.

- 2026-12-07 — Revisados los cambios posteriores al merge: aprobados. Aprobado `immutable_unaccent` para el escenario 59. Sin operaciones destructivas sobre la base local: ni `make db-reset` ni migraciones, por ahora.

- 2026-12-07 — Base local actualizada (opción A) y verificada. Aprobado el paso 6, por partes: 6a `files`, 6b `quoting`, 6c índice. Sin aplicar migraciones, sin commits ni push; revisar antes de cada avance.

- 2026-12-07 — Aprobado el paso 6b, solo en `quoting`. Los problemas fuera de la HU se informan y no se corrigen sin consultar.

- 2026-12-07 — Aprobado completar la búsqueda por encargado y fábrica antes del 6c (en `customers` y `quoting`, sin adaptador, sin migraciones y sin operaciones sobre la base local). El respaldo se documenta aparte.

- 2026-12-09 — Aprobado el paso 8d y autorizado el 9 con `@nestjs/schedule`. Las dos fallas de `guardia.mjs` quedan documentadas: no se modifican en esta HU sin consultar. Condiciones del paso 9:
  1. Se eliminan solo los pendientes con antigüedad **igual o superior** a 24 h (reemplaza el "más de 24 h" anterior).
  2. Nunca los confirmados. 3. Solo por los puertos de `files`. 4. Idempotente, con errores tratados por archivo.
  Sin `npm install` en el contenedor en marcha, sin reconstruir ni reiniciar sin consultar.

- 2026-12-09 — Cerrado el paso 9 y aprobado el paso 10: archivos de integración divididos por caso de uso (máximo 5 `describe`), fake de `FileStoragePort`, factories, escenario 118 (confirmaciones simultáneas contra PostgreSQL) y regla de 24 h o más en la fila 46. Sin ejecutar la integración ni `verificar.mjs` completo; sin migraciones, seeds, commits ni cambios en Prisma o `.env`.

- 2026-12-10 — El encolado de los derivados al confirmar (DOC-25) queda como pendiente externo a HU-13, sujeto a una decisión de arquitectura del equipo (ADR de P-09).

- 2026-12-10 — Documentar la excepción de HU-13 en el orden de validaciones, distinguiendo el comportamiento de los guards de la prioridad del contenido (ver "Orden de las validaciones"). Sin modificar el contrato, sin resolver H5 y sin incorporar todavía los mensajes propuestos para DOC-24.

- 2026-12-10 — Integración en `integration/quotation-workflows` con `develop` y HU-14: las inconsistencias de HU-13 se renumeraron en `docs/seguimiento/inconsistencias-documentales.md`, porque `develop` ya usaba esos números. En este archivo y en el resto de los planes de HU-13, DOC-23 es DOC-36, DOC-24 es DOC-37, DOC-25 es DOC-38 y DOC-26 es DOC-39.

## Orden de las validaciones

La regla general (`.claude/rules/backend.md`, "Orden de los chequeos", y `docs/arquitectura/backend.md`, "Modelo de errores") es: 401 → 400 de forma → 403 → 404 → 409/422 → 400 de contenido. HU-13 difiere en dos puntos de distinta naturaleza (DOC-26 b):

- **El 403 sale antes que el 400 de forma. No es propio de HU-13.** Los guards de sesión y permisos son globales y NestJS los ejecuta antes que los pipes de validación. Lo impreciso es el texto de la regla general; corregirlo está sin decidir y es del equipo.
- **El contenido se valida antes que el 404, el 409 y el 422. Es la excepción de HU-13**, según las decisiones del 2026-12-06 y 2026-12-07:
  - En `POST /quotation-requests`, la fecha, el N.º de pedido y la descripción se validan antes que la fábrica, el encargado y el asignado.
  - En `POST /quotation-requests/{requestId}/documents`, el nombre, el formato y el tamaño del archivo se validan antes que la existencia y el estado de la solicitud.

El contrato todavía no fija este orden y no se modificó.

## Pendientes

Siguen abiertos aunque se apruebe el cierre.

**Auditoría** (`revision.md`):

- H5, **sin decisión**: al reemplazar un `REQUEST_PDF` pendiente, el anterior se borra antes del alta del nuevo (DOC-26 f). El borrado está aprobado; ese orden, no.
- H2 a H11: sin corrección autorizada.

**Externo a HU-13:**

- Encolado de los derivados al confirmar (DOC-25): requiere una decisión de arquitectura del equipo antes de implementarse. Mientras tanto, los archivos confirmados quedan en `PROCESSING`. La auditoría lo sigue señalando en el punto 3.

**Contrato y comportamiento:**

- D-79 y las diferencias de DOC-26 sin reflejar en el contrato.
- DOC-24: mensajes de error que el contrato no define; los de formato por grupo son provisorios hasta su aprobación.
- CU-13 dice que ante un fracaso no se registra la solicitud ni se guarda documentación; falta ajustar Fracaso, A2 y A6 (propuesta N1 de `escenarios.md`, pedida el 2026-12-06).
- El contrato sigue asignando `/files…` a DTC-2; la vista previa, la impresión y la descarga auditada quedaron en DTC-245 (propuesta N6).
- El error 500 del filtro global dice "Unexpected error." y el contrato (§5.2) muestra "Ocurrió un error inesperado." (DOC-26 e). Es anterior a HU-13.
- Decidir si las 24 h como constante de código cumplen "constante configurable".

**Pruebas:**

- `tests.md`, fila 29: ninguna prueba demuestra el orden de los asignables por nombre y después apellido.
- Escenarios 48, 92 y 116: integración diferida hasta que se pueda llegar a `CONCLUDED` y `DISMISSED`; hoy solo unitarias.
- `tests.md`, filas 51 y 52: el encolado de derivados no está implementado ni probado.
- `tests.md`, fila 95: falta probar que después de la limpieza se puede confirmar el mismo registro.
- Escenarios 109, 110, 112 y 114: el `500` no se comprueba por HTTP.
- Escenarios 4 y 117: las pruebas no fuerzan que los dos pedidos se crucen en la base.

**Documentación:**

- `docs/testing/pruebas-backend.md`: corregida solo la descripción de los archivos de integración; falta la revisión general.
- Frases viejas en `backend/test/README.md`, anteriores a HU-13: el contrato se verifica contra `docs/openapi/` y "sin 401 ni 403 por ahora".
- `escenarios.md` dice "más de 24 h" en los escenarios 46, 93, 97, 98, 99, 102, 111 y 115.
- El escenario 94 y "Datos fijos" citan la línea 5003 del contrato (la frase está en la 5081), y el encabezado no menciona la decisión del 2026-12-09.

**Entorno y fuera de la HU:**

- En producción sin `STORAGE_DRIVER=s3` la aplicación arranca con una advertencia y las subidas responden `500`: verificarlo al desplegar (A-09).
- El backend de desarrollo no recarga solo los cambios: reiniciarlo para ver las rutas nuevas.
- Dos casos de `hooks/pruebas` (G10 "sin HU activa") fallan mientras haya una HU en curso.
- Los respaldos no restauran completos (A-08 en `docs/seguimiento/pendientes-actuales.md`).
- `supplier` y `customers` leen `meta.target` en los `P2002`, que con el adaptador `pg` llega vacío. Propuesto como arreglo aparte.

## Resultado de la verificación completa (paso 11)

Corrida por el desarrollador el 2026-12-09, en verde: tipos, lint, formato, fronteras, **1042/1042 unitarias** y **535/535 de integración** (base descartable de Testcontainers).

Se ejecutaron los 7 archivos de integración de HU-13, sin fallos:

- `test/modules/quoting/register-quotation-request.int.spec.ts`
- `test/modules/quoting/list-quotation-requests.int.spec.ts`
- `test/modules/quoting/quotation-assignees.int.spec.ts`
- `test/modules/quoting/request-document-upload.int.spec.ts`
- `test/modules/quoting/confirm-document-upload.int.spec.ts`
- `test/modules/quoting/replace-request-pdf.int.spec.ts`
- `test/modules/files/purge-unconfirmed-files.int.spec.ts`

El **escenario 118** (dos confirmaciones simultáneas del mismo archivo) quedó aprobado contra PostgreSQL.

## Limitaciones conocidas

1. **Objetos huérfanos en S3:** pueden quedar copias en el contenedor definitivo (caída entre la copia y el guardado, guardado con error que no escribió, o falla al borrar la copia propia). La limpieza actual no las elimina.
2. **Sin prueba contra un S3 real:** la integración usa un fake de `FileStoragePort`. La comprobación en un SeaweedFS descartable (paso 7c) es anterior a las operaciones de almacenamiento de la opción B.
3. **Concurrencia entre la limpieza y la confirmación:** probada solo con unitarias, no contra PostgreSQL.
4. **Sin encolado de derivados (H1):** confirmar un archivo no encola su generación y el archivo queda en `PROCESSING`. No se implementa en HU-13: el encolado está contemplado en DTC-245 y condicionado al ADR de P-09 (DOC-25).

## Riesgos R-1 y R-1b (paso 3)

- **R-1:** al reemplazar un `REQUEST_PDF` vencido, una confirmación simultánea del anterior podía quedar sin contenido.
- **R-1b:** dos confirmaciones simultáneas del mismo archivo, con el contenido reemplazado entre ambas, podían borrar o sobrescribir la copia ya confirmada.

**Corrección implementada** (2026-12-09, opción B, aprobada por el desarrollador): cada intento de confirmación copia a su propia clave (`files/{id}/{intento}/original`), el guardado es condicional (registro activo y sin confirmar) y el reemplazo y la limpieza borran solo del contenedor de subidas. Las pruebas unitarias de concurrencia (`confirm-file-upload.concurrency.spec.ts`) pasan, 11/11; `--rapido` 1042/1042, fronteras, lint y formato en verde.

**Atomicidad:** el guardado es una sola sentencia con la condición en el `WHERE`, sin `SELECT` previo. Para dos confirmaciones simultáneas quedó verificada contra PostgreSQL (escenario 118, paso 11).

**Verificaciones pendientes de esta corrección** (además de las "Limitaciones conocidas"):
- Confirmación, reemplazo y limpieza contra un S3 real o descartable.
- Reiniciar el backend de desarrollo para que tome el código nuevo (no se reinició).

## Bitácora

- 2026-12-07 — Plan aprobado. Paso 1 hecho: familias de errores y filtro global. `--rapido` en verde; completa 340/341 (fallo previo).
- 2026-12-07 — Paso 2 hecho: dominio de `quoting`. `--rapido` en verde (735/735). `rules/backend.md` alineada con el filtro global.
- 2026-12-07 — Paso 3 hecho: subsistema `files` (core y fakes). `--rapido` en verde (766/766). Se sumó `ListConfirmedFiles`.
- 2026-12-07 — Paso 4 hecho: puertos y casos de uso de `quoting`. `--rapido` en verde (793/793). Escenarios 114-117.
- 2026-12-07 — Paso 5 hecho: `FindRequester`, `ListActiveUsersByRole`, `FindUserFullName`. `--rapido` en verde (805/805); completa: integración 339/341 (ECONNRESET previo y un timeout intermitente de `supplier`, que solo pasa).
- 2026-12-07 — Integrado `origin/develop` (merge `8b0bbce`, sin conflictos). `FindRequester` adaptado, DOC-23 resuelta. Cliente de Prisma regenerado. `--rapido` en verde (918/918), lint y formato en verde; integración sin correr.
- 2026-12-07 — Integración autorizada y corrida sobre la base descartable (con `DATABASE_URL` inválida como respaldo): 417/418; falla solo el `ECONNRESET` previo de `authorization.int.spec.ts`. Base local sin cambios.
- 2026-12-07 — `ECONNRESET` corregido (aprobado): `startTestApp` usa `app.listen(0, '127.0.0.1')`; lo aplicó `autor-tests` por el guardia G10. `authorization.int.spec.ts` 5/5 y la integración completa 418/418. Sin commitear: va en un commit aparte de HU-13.
- 2026-12-07 — Base local: el desarrollador elige la opción A (vaciar fábricas y encargados, `migrate-deploy`, `seed`, `populate`). Respaldo en `~/tc-local.dump`. El borrado y la migración los ejecuta el desarrollador.
- 2026-12-07 — Paso 6a hecho: `PrismaFileRepository` y `StoredFilePrismaMapper`. Reconocimiento del `P2002` probado en un PostgreSQL temporal. `--rapido` en verde (921/921), lint y formato en verde; las consultas se prueban contra la base en el paso 10.
- 2026-12-07 — Paso 6b (parte propia) hecho: `PrismaQuoteRequestRepository` y `QuoteRequestPrismaMapper`. `--rapido` 923/923, lint y formato en verde; 24 comprobaciones de 6a y 6b sobre una copia temporal de la base, todas bien.
- 2026-12-07 — Paso 6b completo: `FindMatchingManagers`, `RequesterDirectory.findMatching` y filtro en el repositorio. `--rapido` 936/936, lint y formato en verde; 13 comprobaciones del SQL en un PostgreSQL temporal.
- 2026-12-07 — Paso 6c hecho: índice `file_request_pdf_key` en `20261208024144_sprint3_request_pdf_unique` (creada vacía por el desarrollador), comentarios en `schema.prisma` y `cambios-bdd-sprint3.md`. Sin aplicar: la corre el desarrollador. `prisma validate` y `--rapido` (936/936) en verde.
- 2026-12-07 — El desarrollador aplicó la migración con `make migrate-deploy`. Verificado en solo lectura: 17/17 aplicadas e índice `file_request_pdf_key` único, válido y con la definición acordada.
- 2026-12-08 — Aprobado el paso 7 con la opción B (dos buckets), por partes: 7a núcleo, 7b paquetes, 7c adaptador. Sin tocar AWS ni producción.
- 2026-12-08 — Paso 7a escrito (puerto con `keepObject`, entidad, confirmación, repositorio, fake y specs). Verificado: `--rapido` 939/939, lint y formato en verde. Falta aprobar 7b y 7c.
- 2026-12-08 — Pendiente de despliegue: en AWS, dos buckets, CORS, expiración en el de subidas y permisos de lectura, escritura, borrado y listado en los dos.
- 2026-12-08 — Paso 7b hecho: `@aws-sdk/client-s3` y `@aws-sdk/s3-request-presigner` 3.1186.0 (26 paquetes nuevos, sin vulnerabilidades nuevas). `--rapido` 939/939, lint y formato en verde. npm 10 quitó 10 campos `libc` del lockfile (a decidir si se restauran).
- 2026-12-08 — Restauradas las 30 líneas `libc` del lockfile (sin commitear). Paso 7c escrito en `files/infrastructure/external/` (fábrica de clientes, adaptador S3, adaptador sin configurar y specs). SIN VERIFICAR y sin prueba contra SeaweedFS: Docker apagado.
- 2026-12-08 — Paso 7c verificado: `--rapido` 948/948, lint y formato en verde; 22 comprobaciones en un SeaweedFS descartable, todas bien. Paso 7 completo, a la espera de revisión.
- 2026-12-09 — Paso 7 cerrado. Paso 8: elegida la opción A (advertencia al arrancar si en producción no hay S3). Presentado el alcance en partes 8a-8d; a la espera de aprobación.
- 2026-12-09 — Aprobado el plan del paso 8 (8a-8d) y, para el 8d, el ajuste de F1: solo imports entre `*.module.ts` dentro de `infrastructure/` de los subsistemas, con casos de prueba de lo permitido y de lo que se sigue rechazando.
- 2026-12-09 — Paso 8a hecho: `FilesModule`, `FileStorageFactory` y specs. `--rapido` 956/956, lint y formato en verde. Sin conectar a `AppModule` (8d).
- 2026-12-09 — Paso 8b hecho: adaptadores de `quoting` hacia `customers`, `identity` y `files` y sus specs. `--rapido` 965/965, lint y formato en verde. Sin conectar módulos (8d).
- 2026-12-09 — Paso 8c hecho: DTO, respuestas y controllers de `quoting`, `ParseUuidPathPipe`, `code` en los 500 e ids fuera de rango. `--rapido` 1013/1013, fronteras, lint y formato en verde; integración sin correr. A la espera de revisión; falta 8d.
- 2026-12-09 — Paso 8d hecho: `QuotingModule`, `AppModule` y excepción F1 movida a `infrastructure/` (solo clases `*Module`). `--rapido` 1014/1014, fronteras, lint y formato en verde; `AppModule` arranca sin base y las 6 rutas responden 401. Integración sin correr.
- 2026-12-09 — Paso 9 escrito: `PurgeUnconfirmedFiles` (cada hora, con reserva previa del registro), planificador, repositorios y `@nestjs/schedule` 6.1.3 en `package.json` y lockfile. Verificado en un contenedor descartable: tsc, 1028/1028, lint y formato; fronteras en verde. En el contenedor de desarrollo `tsc` falla porque falta instalar el paquete, así que no hay marca de `verificar.mjs`.
- 2026-12-09 — Autorizado y hecho: reconstruir y recrear solo el backend (`build backend` y `up -d -V --no-deps backend`), sin servicio de migraciones ni seed. `--rapido` 1028/1028 y fronteras en verde, con marca. Base sin cambios. R-1 y R-1b siguen pendientes de revisión.
- 2026-12-09 — Paso 10 escrito por autor-tests: 7 archivos de integración (65 escenarios, incluido el 118), fake de `FileStoragePort` y 2 factories. `--rapido` 1042/1042 con los tests compilando, fronteras, lint y formato en verde. **La integración no se ejecutó** (paso 11, requiere autorización: Testcontainers, `migrate deploy` y seed en base descartable).
- 2026-12-09 — Paso 10 cerrado y aprobado, con el filtro del escenario 118 por `UPDATE` de `file` (`4b95c60`). Las pruebas de integración están **escritas y compiladas, todavía no ejecutadas**: su resultado, incluida la atomicidad contra PostgreSQL, sale recién del paso 11.
- 2026-12-09 — Paso 11 hecho: el desarrollador corrió `verificar.mjs` completo, en verde (1042/1042 unitarias, 535/535 de integración, escenario 118 incluido).
- 2026-12-09 — Paso 12 hecho con el alcance autorizado: fakes compartidos documentados en `backend/test/README.md` (`e273080`).
- 2026-12-09 — Cierre documental de los pasos 1-12, a la espera de revisión. Faltan los pasos 13 y 14.
- 2026-12-09 — Paso 13: auditoría independiente realizada (`revision.md`). El desarrollador aprobó el informe, no el cierre de HU-13.
- 2026-12-09 — Paso 13b hecho: arquitectura del backend al día, DOC-24 y DOC-25, filas 51 y 52 de `tests.md`. Sin tocar código, tests, contrato ni `revision.md`; sin ejecutar pruebas.
- 2026-12-10 — Decisión del desarrollador (al aprobar 13b): `docs/arquitectura/backend.md` documenta los borrados físicos de `identity` (`login_attempt` y `user_role`) además de los de `files`.
- 2026-12-10 — Segunda revisión independiente de los puntos 3 y 9: los dos, parcialmente resueltos.
- 2026-12-10 — Paso 13c: correcciones documentales aprobadas (flujo de subida, dependencia `quoting → identity`, DA-05, archivos de integración, DOC-24 a DOC-26). Sin tocar código, pruebas ni contrato.
- 2026-12-10 — Paso 14: cierre administrativo aprobado por el desarrollador, con la auditoría sin resolver y sin autorización para mergear. Estados y conteo de `tests.md` actualizados por lectura de las pruebas; tareas previas al merge en A-09. Sin tocar código ni ejecutar pruebas.
- 2026-12-10 — Correcciones documentales aprobadas: tres frases de `backend/test/README.md`, el encolado (DOC-25) como pendiente externo y el orden de las validaciones. Sin tocar código, pruebas ni contrato; sin ejecutar pruebas ni verificaciones.
