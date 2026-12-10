# Revisión — HU-13 Registrar solicitud de cotización

Escrito por: revisor-hu · 2026-12-09
Base comparada: `ffcc6586686d3471ff311d762606b843c54ec9f8..HEAD` (148 archivos; `git diff HEAD` vacío porque todo está commiteado).
Archivos revisados: los 148 de `git diff --name-only ffcc658..HEAD`. Leídos completos: dominio, casos de uso, puertos, ACL,
controllers, DTO, respuestas, repositorios Prisma, mappers, adaptador S3, fábricas, módulos y planificador de `quoting` y
`files`; los cambios de `customers`, `identity`, `shared/`, `app.module.ts`, `schema.prisma`, la migración, `package.json`,
`.claude/rules/backend.md`, `.claude/hooks/lib/fronteras-reglas.mjs`, `backend/test/README.md`, `test-app.ts` y `docs/`;
las 7 suites de integración de HU-13 (cinco completas, dos por muestra) y una muestra de las unitarias.

**Qué no comprobé leyendo** (no lo doy por bueno): que las suites pasen (lo informa `progreso.md`, paso 11, corrida por el
desarrollador: 1042/1042 unitarias y 535/535 de integración); el comportamiento contra un S3 real o SeaweedFS (CORS,
expiración del contenedor de subidas, tiempos de `CopyObject` de 50 MB); que la tarea programada efectivamente se dispare
en el backend levantado; el contenido de `docs/testing/pruebas-backend.md`; si `tsconfig.build` excluye las carpetas
`test-support/`.

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Fronteras y propiedad del dato (ADR-014) | ✅ | `fronteras.mjs --todo`: "sin violaciones nuevas en 339 archivos". `quoting` escribe solo `quote_request` (`prisma-quote-request.repository.ts:39`) y `files` solo `file` (`prisma-file.repository.ts:40,63,72,90`), según ADR-014 L53-55. `customers` e `identity` se consumen por puerto + ACL sobre casos de uso exportados (`customers.module.ts` `exports: [FindRequester, FindMatchingManagers]`; `identity.module.ts` `exports: [ListActiveUsersByRole, FindUserFullName]`; `files.module.ts:42`). La relajación de F1 (`fronteras-reglas.mjs:115-147`, solo imports de clases `*Module` entre `infrastructure/*.module.ts`) fue aprobada en el paso 8d. Informativo, ajeno a la HU: el hook lista 12 entradas de `customers` en la línea base que ya no hacen falta |
| 2 | `rules/backend.md` (agregado, transiciones, `create`/`reconstruct`, errores, DTO, controller) | ✅ | Entidades y VO con constructor privado, `create`/`reconstruct` y sin setters (`quote-request.entity.ts:44-75`, `stored-file.entity.ts:48-64`, `quote-request-details.vo.ts:26-57`). Errores de las familias de `shared/` con `code` del catálogo y `message` en español (`quoting/core/domain/errors/*`, `files/core/domain/errors/*`). `P2002` resuelto en el repositorio (`prisma-file.repository.ts:47-55,122-128`; `prisma-quote-request.repository.ts:34-49,109-115`). Reloj por `ClockPort`; S3 fuera de transacción (no se abre ninguna). Mappers y respuestas como clases. Controllers delgados. Observaciones Baja: H6, H7, H8 |
| 3 | Contrato: status, `code`, `details`, forma, orden de los chequeos, rechazo sin escritura | ❌ parcialmente resuelto (2026-12-10) | **Resuelto:** el encolado faltante quedó registrado como limitación y como inconsistencia, separado de D-79 (`progreso.md:180`; DOC-25 en `inconsistencias-documentales.md:33,191-197`; `tests.md:81-82`). **Pendiente, registrado pero no resuelto:** el código sigue sin encolar (`confirm-file-upload.use-case.ts:71-77` frente a `API_CONTRACT_SPRINT_3.md:5290,5301-5304`); el alta acepta `factoryId` y `managerId` solo como texto (`requester-ids.constraint.ts:12-23`) y el contrato los declara `Integer` (`:3404-3405,3415-3416`; DOC-24); el `404 FACTORY_NOT_FOUND` del alta no está en el contrato (`register-quote-request.use-case.ts:40-42` frente a `:3514-3557,5857`; DOC-26 a); el orden de los chequeos (DOC-26 b, H9); el 500 en inglés (`all-exceptions.filter.ts:37` frente a `:5809`; DOC-26 e); un pedido rechazado puede haber borrado el PDF anterior (`register-file-upload.use-case.ts:60-69`; DOC-26 f, sin decisión). Detalle en "Segunda revisión" |
| 4 | Máquina de estados: transiciones ilegales rechazadas por la entidad | ✅ | La HU toca solo T1 (alta → `PENDING`, `06-maquinas-de-estado.md` §2), en `QuoteRequest.create` (`quote-request.entity.ts:50-71`). La regla de solicitud cerrada vive en la entidad (`ensureAcceptsDocuments`, `quote-request.entity.ts:78-82`) |
| 5 | Tests (`rules/backend-tests.md`): falsos positivos, redundancia, límites, 70/30 | ✅ | Forma exacta con `Object.keys().sort()` y `toEqual` completos; `details` comparados por `field` (criterio R3-3, `progreso.md:69`); base sin cambios con `snapshotQuotingDb()` antes y después de cada error. Integración: todos los archivos ≤ 5 `describe` × ≤ 5 `it`. Sin etiquetas de CU. Conteo real de declaraciones `it` (sin expandir `it.each`): **U 169** (quoting 80, files 67, customers 9, identity 6, shared 7) · **I 61** (≈ 73/27). Observaciones: H8 (ubicación de fakes) y pendientes conocidos K5 |
| 6 | Cada escenario de `escenarios.md` está en `tests.md`, ninguno borrado ni reescrito | ✅ | Los 118 escenarios tienen fila en `tests.md:31-149` (el 59 en dos, conocido). Citas "ya cubierto" verificadas: 2, 3, 8 y 67 → escenario 1 (`register-quotation-request.int.spec.ts:110-157`); 57 → 50 (`request-document-upload.int.spec.ts:165-166`); 60 → 59 (`list-quotation-requests.int.spec.ts:131`); 96 → 97 y 101 → 99 (`purge-unconfirmed-files.int.spec.ts:69-114`). Salvedad: la fila 51 no puede probar "se encola" (H1); la 95 sigue sin probar la confirmación posterior (K5) |
| 7 | Ningún desvío nuevo ni entrada nueva en la línea base | ✅ | `git diff ffcc658..HEAD -- .claude/hooks/desvios-conocidos.json` vacío. El borrado físico (`prisma-file.repository.ts:70-74`) contradice `backend.md:393`, pero es la excepción autorizada por el desarrollador (`progreso.md:80,88`) y respaldada por ADR-015 L46 y el contrato (`FILE_SIZE_MISMATCH`, "se descarta"); lo que falta es documentarla (punto 9) |
| 8 | Esquema: migración nueva, sin editar las versionadas | ✅ | Una migración nueva, `20261208024144_sprint3_request_pdf_unique/migration.sql`, con solo el índice único parcial `file_request_pdf_key` (SQL que Prisma no expresa); un único commit (`a994605`). `schema.prisma` solo cambia comentarios; la baja de `factory_customer_cuit_active_key` de la lista es correcta (la renombra y borra `20261207154122_fix_factories/migration.sql:30,38`). `cambios-bdd-sprint3.md` actualizado |
| 9 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ❌ parcialmente resuelto (2026-12-10) | **Resuelto, verificado contra el código:** estado de `identity`, `quoting` y `files` (`backend.md:66-67,70`); familias de errores (`:187,338`); flujo de archivos (`:299-307`); dependencia `quoting → identity` (`:271,285`); tarea programada (`:313-315`); borrados físicos (`:399-402`); DA-05 (`:475`); forma de los archivos de integración (`pruebas-backend.md:95`, `backend/test/README.md:70`). Normativa sin editar. **Pendiente:** en `pruebas-backend.md`, "Estado actual" sin `quoting`, `files` ni lo nuevo de `identity`, y "Sin autenticación" falso desde esta HU (`:167-182`), más las referencias al OpenAPI y al contrato del Sprint 2 (`:84,190`); en `backend/test/README.md`, `:12` y `:82`; redacción de DOC-26 b para la subida (409, no 422). Los dos primeros quedan fuera del alcance acordado. Detalle en "Segunda revisión" |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

**Veredicto:** requiere cambios: 2 puntos (3, 9). En la segunda revisión (2026-12-10) los dos quedan parcialmente resueltos.

---

## Hallazgos

Defectos y observaciones nuevos (no registrados en `progreso.md`).

### H1 · Media · El confirmar no encola el procesamiento y no está registrado

- **Evidencia:** `backend/src/subsystems/files/core/application/use-cases/confirm-file-upload.use-case.ts:71-77`
  (marca la confirmación y responde); ningún puerto de cola en `files/core/domain/ports/`.
- **Contra:** `API_CONTRACT_SPRINT_3.md:5301-5304` ("Encola la generación de los derivados… Confirmar dos veces no encola
  dos tareas") y `:5118-5120` (la cola y los conversores requieren un ADR antes, P-09); escenario 51 (`escenarios.md:95`).
- **Impacto:** todo archivo confirmado queda en `PROCESSING` para siempre, sin miniatura ni vista previa; el frontend
  que consulte `GET /files/{id}` hasta que cambie no termina nunca. La fila 51 de `tests.md` figura cubierta, pero la parte
  "se encola" no tiene ni puede tener prueba hoy.
- **Recomendación:** no implementarlo sin el ADR de P-09. Registrarlo en `progreso.md` como limitación conocida y en
  `docs/seguimiento/` (pendiente o inconsistencia contrato ↔ implementación), y anotar en `tests.md` fila 51 que el
  encolado queda fuera hasta ese ADR.

### H2 · Baja · La URL de subida no limita el tamaño

- **Evidencia:** `files/infrastructure/external/s3-file-storage.adapter.ts:37-43` (firma solo `content-type`).
- **Contra:** RNF07 / contrato `:5228` (50 MB por archivo).
- **Impacto:** quien tenga la URL puede subir hasta el máximo de S3 (5 GB por PUT) durante 30 minutos. La confirmación lo
  detecta y descarta, así que la integridad se mantiene, pero el contenedor de subidas acumula costo y tráfico hasta la
  limpieza o la expiración.
- **Recomendación:** firmar también `content-length` con el tamaño declarado, o usar un POST prefirmado con
  `content-length-range`.

### H3 · Baja · El `mimeType` del cliente se firma y se guarda sin validar

- **Evidencia:** `quoting/infrastructure/http/dto/request-document-upload.request.dto.ts:21-24`;
  `files/core/application/use-cases/register-file-upload.use-case.ts:58`.
- **Contra:** el contrato lo declara informativo (`:5227`), así que hoy cumple; el riesgo es para DTC-245.
- **Impacto:** el objeto queda en S3 con el `Content-Type` que mandó el navegador (por ejemplo, `text/html` con extensión
  `.pdf`). Si después se sirve el original con ese tipo, el navegador puede interpretarlo.
- **Recomendación:** derivar el `Content-Type` de la extensión validada, o asegurar en DTC-245 que la descarga fuerce
  `ResponseContentType` y `Content-Disposition: attachment`. Tratar el contenido como no confiable en el procesamiento
  (P-09): hoy solo se valida la extensión.

### H4 · Baja · `fileName` admite cualquier carácter

- **Evidencia:** `quoting/core/domain/document-policy.ts:45-52` (solo vacío, largo y extensión).
- **Contra:** contrato `:5226` (cumple); la clave de S3 no usa el nombre (`stored-file.entity.ts:55,91`), así que no hay
  recorrido de rutas.
- **Impacto:** caracteres de control o comillas quedan en `original_name` y pueden romper un `Content-Disposition` futuro.
- **Recomendación:** codificar el nombre (RFC 5987) al servirlo en DTC-245.

### H5 · Baja · Si el alta del reemplazo falla por la base, el anterior ya se borró

- **Evidencia:** `files/core/application/use-cases/register-file-upload.use-case.ts:60-70` (borra el anterior y después
  llama a `addIfSlotFree`, que relanza cualquier error que no sea del índice).
- **Contra:** `rules/backend.md:86` ("un pedido rechazado no escribe nada") y RP1 (`progreso.md:91`, "sin cambios de
  estado ni de registros").
- **Impacto:** bajo: el anterior era reemplazable (URL vencida y sin contenido válido); el usuario recibe un 500 y vuelve a
  pedir.
- **Recomendación:** dejarlo documentado, o borrar el anterior después del alta exitosa (con el índice, eso requiere
  reordenar o hacerlo en una transacción sin llamadas a S3 adentro).

### H6 · Baja · El ACL de `files` deja pasar los errores de `files` a `quoting`

- **Evidencia:** `quoting/infrastructure/acl/files-request-documents.adapter.ts:40-45`.
- **Contra:** `docs/arquitectura/backend.md:246` (el adaptador traduce entre vocabularios).
- **Impacto:** bajo: los `code` ya son los del contrato. Acopla `quoting` a las clases de error de `files`.
- **Recomendación:** aceptarlo y dejarlo dicho en `backend.md`, o traducirlos a errores de `quoting` en el adaptador.

### H7 · Baja · La decisión de reemplazo vive en el caso de uso

- **Evidencia:** `files/core/application/use-cases/register-file-upload.use-case.ts:79-86`.
- **Contra:** `rules/backend.md:60-61` (un `if` sobre una regla del negocio es de la entidad).
- **Impacto:** de diseño: la regla "ocupa el lugar si está confirmado, con la URL vigente o con el contenido bien subido"
  queda repartida entre el caso de uso y `StoredFile`.
- **Recomendación:** un método de `StoredFile` (por ejemplo, `occupiesSlot(now, uploadedSize | null)`) que reciba lo que
  devolvió `statObject`.

### H8 · Baja · Fakes de puertos dentro de `core/application`

- **Evidencia:** `quoting/core/application/use-cases/test-support/quoting-fakes.ts`,
  `files/core/application/use-cases/test-support/files-fakes.ts`.
- **Contra:** `rules/backend-tests.md:14-15` (fakes en `infrastructure/persistence/in-memory/`) y la anatomía de
  `backend.md:76-95`.
- **Impacto:** código de prueba dentro de `core`; no comprobé si el build de producción lo excluye.
- **Recomendación:** moverlos a `infrastructure/persistence/in-memory/` (o a una carpeta de prueba reconocida), o
  documentar la excepción.

### H9 · Baja · El orden de los chequeos de la HU no coincide con la regla general

- **Evidencia:** guards antes que pipes (403 antes del 400 de forma, escenario 84); `register-quote-request.use-case.ts:38`
  valida contenido (fecha futura, largos) antes del 404 de fábrica y los 422; `request-document-upload.use-case.ts:36`
  valida el archivo antes del 404.
- **Contra:** `rules/backend.md:85` y `backend.md:364` (401 → 400 de forma → 403 → 404 → 409/422 → 400 de contenido).
- **Impacto:** ninguno funcional: sigue decisiones explícitas del desarrollador (Dec. 1-2, R3-4, Apr. 3;
  `progreso.md:43,63,70,82`). El riesgo es que la próxima HU tome la regla general y no la de esta.
- **Recomendación:** registrar el criterio (N8 de `escenarios.md`) y decidir si la regla general cambia o si esto es una
  excepción de `quoting`.

### H10 · Baja · Consultas N+1 en el listado

- **Evidencia:** `quoting/core/application/use-cases/list-quote-requests.use-case.ts:40-46` y
  `quote-request-assembler.ts:21-24` (por cada solicitud: fábrica, rubro, encargado, usuario y empleado).
- **Impacto:** unas 5 consultas por ítem (≈ 100 con `limit=20`; hasta ≈ 500 con `limit=100`).
- **Recomendación:** casos de uso de lectura por lote en `customers` e `identity`.

### H11 · Baja · Otras observaciones menores

- `prisma-file.repository.ts:76-83`: `findUnconfirmedCreatedUpTo` no pagina; si se acumulan muchos abandonados, la corrida
  los carga todos.
- `prisma-file.repository.ts:89-95`: la reserva de la limpieza reutiliza `is_active = false`. Si en el futuro se da de
  baja lógica un archivo sin confirmar, la limpieza lo borra físicamente.

---

## Limitaciones y pendientes ya registrados en `progreso.md`

| # | Qué | Dónde se registró | Severidad (opinión) | Comentario |
| --- | --- | --- | --- | --- |
| K1 | Objetos huérfanos en el contenedor definitivo; la limpieza no los ve | `progreso.md:175` | Media | No rompe datos, pero crece sin control. Conviene una tarea de conciliación o una regla de ciclo de vida por prefijo antes de producción |
| K2 | Sin prueba contra un S3 real después de la opción B (`keepObject`, `deleteKept`) | `progreso.md:176,189` | Media | El fake no reproduce fallas ni tiempos. `requestTimeout` de 10 s (`s3-client.factory.ts:13`) con `CopyObject` de 50 MB sin verificar. Probar en SeaweedFS o un bucket antes del merge |
| K3 | Concurrencia limpieza ↔ confirmación probada solo con unitarias | `progreso.md:177` | Baja | Las dos escrituras son condicionales en una sola sentencia (`prisma-file.repository.ts:63-66,90-93`), el mismo patrón que validó el escenario 118 |
| K4 | Documentación del paso 12 sin actualizar (`backend.md`, DOC-24, `pruebas-backend.md`) | `progreso.md:138-141` | Media | Es el ❌ del punto 9: bloquea el cierre según `rules/docs.md` |
| K5 | `tests.md` con estados viejos (⏳ en filas ya ejecutadas), escenario 59 en dos filas, fila 95 sin probar la confirmación posterior; la cita de la fila 95 (`PRG.spec` › "no toca un registro de menos de 24 h") no coincide con ningún `it` de `purge-unconfirmed-files.use-case.spec.ts` | `progreso.md:142,147-149` | Baja | Corregir en el paso 14 |
| K6 | Las 24 h son una constante de código (`stored-file.entity.ts:43`) | `progreso.md:150` | Baja | Si "configurable" (Apr. 3) significa por entorno, no cumple; falta la decisión del desarrollador |
| K7 | En producción sin S3 la app arranca con una advertencia y las subidas dan 500 (opción A) | `progreso.md:214` | Baja | Decisión tomada; conviene que el despliegue verifique `STORAGE_DRIVER=s3` |
| K8 | Despliegue pendiente: dos buckets, CORS, expiración del de subidas y permisos | `progreso.md:210` | Media | Sin la expiración, las subidas nunca confirmadas que la limpieza no alcance quedan para siempre. Contrato `:5194-5195` (CORS y `Range`) |
| K9 | `escenarios.md` dice "más de 24 h" en varios escenarios; cita de L5003 desactualizada | `progreso.md:145-146` | Baja | Documental |
| K10 | Integración diferida de 48, 92 y 116 (estados no alcanzables) | `progreso.md:50` (Dec. 8) | Baja | Cubiertos con unitarias en `UPL.spec` |
| K11 | El 500 del filtro dice "Unexpected error." y el contrato §5.2 muestra el texto en español | `progreso.md:154` | Baja | Fuera de la HU; ahora además lleva `code: INTERNAL_SERVER_ERROR` en todos los módulos (`all-exceptions.filter.ts:74`, aprobado en P4-2) |
| K12 | `supplier` y `customers` leen `meta.target` en `P2002`, vacío con el adaptador `pg` | `progreso.md:155` | Media (fuera de la HU) | Puede dejar sin traducir conflictos de unicidad de esos módulos |

---

## Seguridad y almacenamiento

| Tema | Resultado | Evidencia |
| --- | --- | --- |
| Autenticación | ✅ | Guards globales de sesión y permisos (`identity.module.ts`, `APP_GUARD`). 401 en los 6 endpoints, sin token y con token inválido (`list-quotation-requests.int.spec.ts:250-265`) |
| RBAC por endpoint | ✅ | `quote-request:manage` (solo ERP) en el alta, la subida y la confirmación (`quotation-requests.controller.ts:23`, `quotation-request-documents.controller.ts:21`); `quote-request:read` (ERP y EC) en el listado, el detalle y los asignables (`quotation-requests.controller.ts:39,45`, `quotation-assignees.controller.ts:8`). Los permisos están sembrados por migración (`20261102140743_identity_auth_rework/migration.sql:98`, `20261205231826_sprint3_constraints_permissions/migration.sql:92`). Coincide con `escenarios.md` §Permisos |
| Acceso a recursos ajenos | ✅ | La confirmación exige que el archivo sea de la solicitud de la ruta (`confirm-file-upload.use-case.ts:39`, `stored-file.entity.ts:71-73`); 404 `FILE_NOT_FOUND` si no (`confirm-document-upload.int.spec.ts:173-190`). No hay restricción por usuario dentro del rol: el contrato da acceso a todas las solicitudes al ERP y al EC |
| URL prefirmadas | ⚠️ | PUT, 30 minutos, `Content-Type` firmado, cliente de firma separado (`s3-file-storage.adapter.ts:35-50`, `s3-client.factory.ts:20-23`). El tamaño no está firmado (H2). La URL sigue sirviendo después de confirmar, pero no afecta al confirmado: la confirmación copia a otra clave del contenedor definitivo |
| Tipo, tamaño y nombre del archivo | ⚠️ | Extensión por `type` en minúsculas, 1 B a 50 MB, nombre de 1 a 255 (`document-policy.ts:39-67`); tamaño real verificado al confirmar (`confirm-file-upload.use-case.ts:46-53,66-69`). No se valida el contenido ni el `mimeType` (H3); el nombre admite cualquier carácter (H4) |
| Claves de objetos | ✅ | Derivadas de UUID, sin datos del usuario: `files/{id}/original` y `files/{id}/{intento}/original` (`stored-file.entity.ts:55,91`). `encodeURI` en `CopySource` sobre claves que solo tienen UUID |
| Concurrencia | ✅ | Índice único parcial para el PDF (`migration.sql`) y `P2002` reconocido solo de ese índice (`prisma-file.repository.ts:122-128`); confirmación con `WHERE` condicional (`:61-68`); reserva de limpieza condicional (`:89-95`); correlativo con reintento sobre el índice único (`prisma-quote-request.repository.ts:34-49`). Escenarios 4, 117 y 118 en integración (resultado según `progreso.md`). Pendiente K3 |
| Limpieza | ✅ | Cada hora, sin solapar corridas (`purge-unconfirmed-files.scheduler.ts:16`); 24 h o más inclusive (`stored-file.entity.ts:67-69`, `prisma-file.repository.ts:78`); solo sin confirmar y solo del contenedor de subidas; errores por archivo con reintento (`purge-unconfirmed-files.use-case.ts:31-58`). No comprobé que se dispare en el backend levantado. Pendientes K1, K8, H11 |
| Configuración y secretos | ✅ | Credenciales por variables de entorno o rol IAM, nada en el código (`s3-client.factory.ts:26-32`); la validación del entorno exige los dos buckets con `STORAGE_DRIVER=s3` (`env.validation.ts:144-157`, anterior a la HU). No leí archivos `.env*`. Los logs no incluyen URL firmadas ni credenciales (`confirm-file-upload.use-case.ts:110`, `purge-unconfirmed-files.use-case.ts:36`). Pendiente K7 |
| Dependencias nuevas | ✅ | `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner` y `@nestjs/schedule`, aprobadas (`progreso.md:74,128`) |

---

## Riesgos externos

- **Pendiente de auditoría pre-merge:** "Posible duplicación del subsistema `quoting` por trabajo paralelo de otro agente."
  No se investigó en esta revisión: no se miraron otras ramas, worktrees, stashes ni implementaciones fuera de
  `feat/hu-13-registrar-solicitud-cotizacion`, y no se afirma nada sobre ellas.

---

## Segunda revisión (2026-12-10): puntos 3 y 9

Escrito por: revisor-hu · 2026-12-10. Alcance acotado a los puntos 3 y 9. Base: `ffcc658..HEAD`, con el commit `9be55c8`,
más los cambios sin commitear de `git diff HEAD` (`docs/arquitectura/backend.md`, `backend/test/README.md`,
`docs/testing/pruebas-backend.md`, `docs/seguimiento/inconsistencias-documentales.md` y `progreso.md`). Cada afirmación de
los documentos la contrasté con el código actual y con el contrato vigente; no tomé nada de la primera revisión como
cierto. Los números de línea de `progreso.md` y de `backend.md` citados abajo son los del árbol de trabajo actual (los
del primer informe corresponden a la versión anterior).

`progreso.md:233` ya dice "Segunda revisión independiente de los puntos 3 y 9: los dos, parcialmente resueltos", y esa
entrada se escribió antes de esta revisión. La conclusión de abajo sale de la verificación propia y coincide con ella.

### Punto 3 · Contrato: parcialmente resuelto (sigue ❌)

**Resuelto**

- **H1 quedó registrado**, como pedía su recomendación: limitación 4 en `progreso.md:180`, DOC-25
  (`inconsistencias-documentales.md:33,191-197`) y filas 51 y 52 de `tests.md:81-82`, que ya no dan por probado el
  encolado.
- **D-79 y H1 están tratados por separado.** DOC-24 (`inconsistencias-documentales.md:32,171-173`) trata solo los tipos,
  como contradicción interna del contrato: D-79 (`API_CONTRACT_SPRINT_3.md:6192`; también `:2873,5617`) frente al cuerpo
  del alta (`:3404-3405,3415-3416`, `Integer`). DOC-25 trata solo el encolado, condicionado al ADR de P-09 (`:5118-5120,6223`)
  y a DTC-245 (`task-archivos-y-previsualizaciones.md:112,301-305`). Ninguna de las dos remite a la otra.
- **DOC-24 describe bien el código:** `requester-ids.constraint.ts:12-23` acepta solo cadenas de dígitos y señala los dos
  campos en `managerId`, así que el cuerpo de ejemplo del contrato (números) responde 400. Las filas de "Ingresá el dato"
  coinciden con `required-field-message.ts:11-13` y `request-document-upload.request.dto.ts:15-27` (vacío en `type`,
  `mimeType` y `sizeBytes`; `fileName` vacío pasa el DTO y lo rechaza la política).
- **DOC-26** presenta a–d como "Decididas por el desarrollador, pendientes de reflejar en la documentación normativa"
  (`inconsistencias-documentales.md:201-208`) y e–f como "Pendientes, sin decisión" (`:210-215`). H5 (f) no aparece como
  aprobado ni ahí ni en `progreso.md:143` ("sin decisión"). Las atribuciones coinciden con `progreso.md`:
  a ↔ `:60`; b ↔ `:45,65,72`; c ↔ `:83,90-92`; d ↔ `:102`; e ↔ `:142,156` (fuera de la HU, sin decisión); f ↔ `:143`.

**Pendiente (registrado, no resuelto)**

| Pendiente | Evidencia | Qué cambio requiere |
| --- | --- | --- |
| Encolado de los derivados al confirmar | `confirm-file-upload.use-case.ts:71-77` responde sin encolar; en `files/core/domain/ports/` solo hay `file-storage.port.ts` y `file.repository.ts`. Contrato `:5290,5301-5304` | ADR de P-09 (infraestructura nueva) y después código y pruebas, fuera de HU-13 |
| Tipos de `factoryId` y `managerId` en el alta (DOC-24) | Contrato `:3404-3405,3415-3416` frente a D-79 `:6192` y al código | Edición de la normativa (contrato), con autorización del usuario. El código no cambia. `progreso.md:61` cita "L3362-3363", que hoy son las líneas 3404-3405 y 3415-3416 |
| `404 FACTORY_NOT_FOUND` en el alta (DOC-26 a) | `register-quote-request.use-case.ts:40-42`; el contrato no lo lista en `:3514-3557` ni en el catálogo `:5857` | Edición de la normativa (contrato) |
| Orden de los chequeos (DOC-26 b, H9) | `register-quote-request.use-case.ts:38-49` y `request-document-upload.use-case.ts:35-42` frente a `rules/backend.md` ("Orden de los chequeos") y `backend.md:370` | Normativa: formalizar el orden en el contrato (`progreso.md:72`). Para la regla general, decisión del desarrollador: excepción de `quoting` o cambio de la regla (ADR o cambio aprobado en `rules/backend.md` y `backend.md`) |
| Reemplazo del `REQUEST_PDF` pendiente y las 24 h como criterio de limpieza (DOC-26 c y d) | `register-file-upload.use-case.ts:76-89`; `confirm-file-upload.use-case.ts:16-21`; contrato `:5079-5081,5276` | Edición de la normativa (contrato) |
| 500 en inglés (DOC-26 e, K11) | `all-exceptions.filter.ts:37` (`'Unexpected error.'`) frente a `:5809` (`"Ocurrió un error inesperado."`) | Decisión y código en el filtro global, que afecta a todos los módulos; fuera de HU-13 |
| Un pedido rechazado puede haber escrito (DOC-26 f, H5 ampliado) | `register-file-upload.use-case.ts:60-64` borra el registro anterior y su subida; después, si `addIfSlotFree` devuelve `false`, responde `SLOT_OCCUPIED` (`:68-69`, que llega como 400 en `type` por `request-document-upload.use-case.ts:50-52`); si la base falla, 500. Contra "Un pedido rechazado no escribe nada" (`rules/backend.md`, `backend.md:370`) | Decisión del desarrollador (aceptarlo y documentarlo como excepción) o código (borrar después del alta, o reordenar). Hoy está sin decisión |

**Corrección al primer informe:** la fila 3 original daba por cumplido el "rechazo sin escritura". El caso de carrera
(otro pedido ocupa el lugar entre el borrado y el alta) no estaba en H5 y contradice esa afirmación. DOC-26 f lo recoge. No
edito H5: queda ampliado por esta sección.

**Imprecisión en DOC-26 b** (`inconsistencias-documentales.md:206`): dice que en el pedido de subida el contenido se valida
"antes del 404 y del 422". En la subida, el rechazo por estado es `409 QUOTATION_REQUEST_CLOSED`
(`request-document-upload.use-case.ts:42`, contrato `:5283-5284`), y el 400 de lugar ocupado sale después del 404 y el 409
(`:50-52`). Requiere una corrección de redacción en `docs/seguimiento/`.

**Observación sobre DOC-25:** "pendiente en DTC-245" se apoya en la tarea (`task-archivos-y-previsualizaciones.md:112`),
no en una decisión registrada. La decisión de `progreso.md:68` asignó `…/confirm` a HU-13 sin separar el encolado, y
`progreso.md:180` dice solo que no se implementa en HU-13 (aprobado con el paso 13b, `progreso.md:36`). Conviene que el
desarrollador lo registre como decisión en "Decisiones del desarrollador".

### Punto 9 · Documentación: parcialmente resuelto (sigue ❌)

**Resuelto (cada afirmación, comparada con el código)**

- Estado de los subsistemas (`backend.md:66-67,70`): coincide con los casos de uso de `identity` (12, sin cambio de
  contraseña, modificación ni baja), de `quoting` (alta, listado, detalle, asignables, pedir y confirmar subida) y de
  `files` (registro, confirmación, listado de confirmados y limpieza).
- Familias de errores (`backend.md:187,338`): en `shared/domain/errors/` existen `validation`, `not-found`, `conflict` y
  `business-rule`, y no existen `ForbiddenActionError` ni `LockedError`. `files` las usa (`file-not-found.error.ts:4`,
  `file-not-uploaded.error.ts:3`, `file-size-mismatch.error.ts:3`).
- Flujo de archivos en tres pasos (`backend.md:299-307`): coincide con `request-document-upload.use-case.ts`,
  `register-file-upload.use-case.ts`, `confirm-document-upload.use-case.ts:19-24` y `confirm-file-upload.use-case.ts:37-77`.
  No promete el encolado.
- Dependencia `quoting → identity` (`backend.md:271,285`): coincide con los casos de uso exportados por `identity`.
- Tarea programada (`backend.md:313-315`): `purge-unconfirmed-files.scheduler.ts:16` (cada hora) y
  `prisma-file.repository.ts:78` (`lte`, 24 h o más).
- Borrados físicos (`backend.md:399-402`): `prisma-file.repository.ts:70-74` (solo sin confirmar),
  `prisma-login-throttle.ts:55` y `prisma-user.repository.ts:64-69`. Respaldados por decisiones registradas
  (`progreso.md:82,90,232`).
- DA-05 (`backend.md:475`): `files.module.ts:22` carga `storage.config`; `jwt.config` y `database.config` no se cargan con
  `forFeature`.
- Forma de los archivos de integración: `pruebas-backend.md:95` y `backend/test/README.md:70`; existe
  `register-quotation-request.int.spec.ts`.
- La normativa no se editó: `git diff --name-only ffcc658 -- docs/` (con el árbol de trabajo) solo lista
  `docs/arquitectura/`, `docs/database/`, `docs/seguimiento/` y `docs/testing/`. Sin bitácora en los cambios y sin filas
  nuevas en "Desvíos conocidos".

**Pendiente**

| Pendiente | Evidencia | Qué cambio requiere |
| --- | --- | --- |
| "Estado actual" de las pruebas sin `quoting`, `files` ni lo nuevo de `identity`, con la proporción U/I vieja | `pruebas-backend.md:167-177` | Descriptiva, en esta HU según `rules/docs.md`. **Fuera del alcance acordado por el desarrollador** (solo la descripción de los archivos de integración; la revisión general queda para después, `progreso.md:141`) |
| "Sin autenticación… cuando exista, cada endpoint suma un 401 y un 403" | `pruebas-backend.md:182`; HU-13 ya prueba 401 (`list-quotation-requests.int.spec.ts:262`) | Descriptiva. Fuera del alcance acordado |
| Referencias al OpenAPI y a un contrato fijo | `pruebas-backend.md:84,190` (`API_CONTRACT_SPRINT_2.md`), contra `CLAUDE.md` (el OpenAPI no se consulta) y `rules/docs.md` ("nunca … un contrato fijo") | Descriptiva. Anterior a HU-13; fuera del alcance acordado |
| Frases viejas del README de integración | `backend/test/README.md:12` (`docs/openapi/`) y `:82` ("Sin 401 ni 403 por ahora"); registradas en `progreso.md:145` como anteriores a HU-13, aunque HU-13 las vuelve más inexactas al sumar pruebas de 401 y 403 | Descriptiva |
| Redacción de DOC-26 b (409, no 422, en la subida) | `inconsistencias-documentales.md:206` | Seguimiento |

**Observación, sin ❌:** `backend.md:399-402` redefine un principio de "Persistencia" ("ningún repositorio hace borrado
físico") y suma excepciones de `files` e `identity`. Está respaldado por decisiones registradas (`progreso.md:82,90,232`),
así que no lo marco. `rules/docs.md` ("Lo que no se actualiza de paso") sugiere formalizarlo con un ADR si el equipo lo
considera una regla. La regla general del orden de los chequeos (`backend.md:370`) no se tocó, que es lo correcto: la
diferencia queda como decisión pendiente (DOC-26 b, H9).

### Qué no comprobé

- No ejecuté pruebas, `verificar.mjs` ni nada contra la base o S3: el comportamiento HTTP (por ejemplo, el 400 con
  identificadores numéricos) lo deduzco leyendo el código.
- De la tabla de mensajes de DOC-24 verifiqué los identificadores y las filas de "Ingresá el dato"; las demás (listado,
  `search`, formatos), no.
- "Ningún caso de uso guarda todavía un usuario existente" (`backend.md:402`): lo apoyo en el comentario de
  `prisma-user.repository.ts:64` y en que `identity` no tiene casos de uso de modificación, no en una búsqueda de llamadas.
- Las otras filas del informe (1, 2 y 4 a 8), `tests.md` fuera de las filas 51 y 52, y las partes de `backend.md` y
  `pruebas-backend.md` que no cambiaron. Tampoco la posible duplicación del subsistema `quoting`.

### Partes del informe anterior que quedaron superadas

- Fila 3: "no está implementado ni registrado" pasa a "registrado, no implementado"; "rechazos sin escritura" queda
  corregido por DOC-26 f.
- H1: la recomendación documental está cumplida; la implementación sigue pendiente.
- H5: ampliado al caso de carrera (DOC-26 f). H9: registrado como DOC-26 b. K11: registrado como DOC-26 e.
- K4: superado en `backend.md` y DOC-24; `pruebas-backend.md` sigue pendiente, fuera del alcance acordado.
- Fila 7: "lo que falta es documentarla" queda cumplido (`backend.md:400-401`).
- "Qué no comprobé leyendo": el contenido de `pruebas-backend.md` ahora sí lo leí (líneas 75 a 191).
