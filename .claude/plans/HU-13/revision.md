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
| 3 | Contrato: status, `code`, `details`, forma, orden de los chequeos, rechazo sin escritura | ❌ | El efecto "Encola la generación de los derivados" de `POST …/confirm` (`API_CONTRACT_SPRINT_3.md:5301-5304`) no está implementado ni registrado como limitación o desvío: `confirm-file-upload.use-case.ts:71-77` confirma y responde sin encolar nada; no hay ninguna mención en `progreso.md` ni en `escenarios.md` salvo el escenario 51 (`escenarios.md:95`). Ver H1. El resto cumple: status, `code` y forma verificados en las suites (`register-quotation-request.int.spec.ts:108-141`, `list-quotation-requests.int.spec.ts:181-225`, `request-document-upload.int.spec.ts:63-93`); rechazos sin escritura (validación antes de leer y escribir en `register-quote-request.use-case.ts:38-65`, `request-document-upload.use-case.ts:35-53`). El orden 403 → 400 de forma y 400 de contenido → 404/422 sigue las decisiones Dec. 1-2, R3-4 y Apr. 3 (`progreso.md:43,63,70,82`), no el orden general de `rules/backend.md:85` (H9) |
| 4 | Máquina de estados: transiciones ilegales rechazadas por la entidad | ✅ | La HU toca solo T1 (alta → `PENDING`, `06-maquinas-de-estado.md` §2), en `QuoteRequest.create` (`quote-request.entity.ts:50-71`). La regla de solicitud cerrada vive en la entidad (`ensureAcceptsDocuments`, `quote-request.entity.ts:78-82`) |
| 5 | Tests (`rules/backend-tests.md`): falsos positivos, redundancia, límites, 70/30 | ✅ | Forma exacta con `Object.keys().sort()` y `toEqual` completos; `details` comparados por `field` (criterio R3-3, `progreso.md:69`); base sin cambios con `snapshotQuotingDb()` antes y después de cada error. Integración: todos los archivos ≤ 5 `describe` × ≤ 5 `it`. Sin etiquetas de CU. Conteo real de declaraciones `it` (sin expandir `it.each`): **U 169** (quoting 80, files 67, customers 9, identity 6, shared 7) · **I 61** (≈ 73/27). Observaciones: H8 (ubicación de fakes) y pendientes conocidos K5 |
| 6 | Cada escenario de `escenarios.md` está en `tests.md`, ninguno borrado ni reescrito | ✅ | Los 118 escenarios tienen fila en `tests.md:31-149` (el 59 en dos, conocido). Citas "ya cubierto" verificadas: 2, 3, 8 y 67 → escenario 1 (`register-quotation-request.int.spec.ts:110-157`); 57 → 50 (`request-document-upload.int.spec.ts:165-166`); 60 → 59 (`list-quotation-requests.int.spec.ts:131`); 96 → 97 y 101 → 99 (`purge-unconfirmed-files.int.spec.ts:69-114`). Salvedad: la fila 51 no puede probar "se encola" (H1); la 95 sigue sin probar la confirmación posterior (K5) |
| 7 | Ningún desvío nuevo ni entrada nueva en la línea base | ✅ | `git diff ffcc658..HEAD -- .claude/hooks/desvios-conocidos.json` vacío. El borrado físico (`prisma-file.repository.ts:70-74`) contradice `backend.md:393`, pero es la excepción autorizada por el desarrollador (`progreso.md:80,88`) y respaldada por ADR-015 L46 y el contrato (`FILE_SIZE_MISMATCH`, "se descarta"); lo que falta es documentarla (punto 9) |
| 8 | Esquema: migración nueva, sin editar las versionadas | ✅ | Una migración nueva, `20261208024144_sprint3_request_pdf_unique/migration.sql`, con solo el índice único parcial `file_request_pdf_key` (SQL que Prisma no expresa); un único commit (`a994605`). `schema.prisma` solo cambia comentarios; la baja de `factory_customer_cuit_active_key` de la lista es correcta (la renombra y borra `20261207154122_fix_factories/migration.sql:30,38`). `cambios-bdd-sprint3.md` actualizado |
| 9 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ❌ | Normativa sin tocar (`git diff ffcc658..HEAD -- docs/` solo cambia `docs/database/` y `docs/seguimiento/`). Pero `docs/arquitectura/backend.md` quedó vieja con esta HU: `quoting` y `files` figuran "Propuesto" (`backend.md:67,70`); el modelo de errores dice "Propuesta, todavía sin implementar" y las familias "pendientes" (`backend.md:187,332`), y ya existen y las traduce el filtro global; la excepción de borrado físico autorizada no figura (`backend.md:393`); "Tareas programadas" no menciona la limpieza de `files` (`backend.md:309`). `rules/docs.md` pide actualizarlo en la misma HU. Está registrado como pendiente en `progreso.md:138-141` (K4) |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

**Veredicto:** requiere cambios: 2 puntos (3, 9)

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
