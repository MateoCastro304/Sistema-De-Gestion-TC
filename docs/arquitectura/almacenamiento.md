# Almacenamiento de archivos (S3 y SeaweedFS)

Esta guía explica cómo se guardan los archivos del sistema (planos, PDF de las solicitudes, fotos, modelos 3D) y cómo
se programa con ellos, del lado del backend y del frontend. Al final está cómo mirar los buckets en tu máquina.

Las decisiones que la sostienen están en [ADR-014](../decisiones/014-subsistemas.md#subsistema-files) (el subsistema
`files`) y [ADR-015](../decisiones/015-archivos-de-cotizacion.md) (subida directa con URL firmada). Los endpoints y
sus respuestas, en el contrato vigente (§3.15).

---

## 1. Qué es y dónde vive

El contenido de los archivos no se guarda en la base: va a un almacenamiento de objetos compatible con S3. La base
solo guarda el registro (tabla `file`): a qué entidad pertenece, el nombre, el tamaño y la **clave** del objeto.

| Entorno | Almacenamiento | Cómo se levanta |
| --- | --- | --- |
| Desarrollo | **SeaweedFS**, un servidor compatible con S3, en el contenedor `seaweed` (puerto `8333`, solo en `127.0.0.1`) | `make storage-up` (o `make dev-up`, que lo incluye) |
| Producción | Amazon S3 ([ADR-009](../decisiones/009-deploy-infrastructure.md), pendiente de aprobación) | Todavía no está desplegado |
| Pruebas | Ninguno: un fake en memoria reemplaza al puerto ([§6](#6-pruebas)) | — |

Como SeaweedFS habla la misma API que S3, el backend usa el SDK de AWS en los dos casos; lo único que cambia es la
configuración ([§5](#5-configuración)).

### Los tres buckets

| Bucket (nombre en dev) | Qué guarda | Quién escribe | Cuánto dura |
| --- | --- | --- | --- |
| `S3_BUCKET_UPLOADS` (`torneria-subidas`) | Lo que sube el navegador, antes de confirmarse | El navegador, con una URL firmada | **Se borra solo al día** (regla de expiración del bucket) |
| `S3_BUCKET` (`torneria-archivos`) | Las copias definitivas de los archivos confirmados | El backend al confirmar, y el conversor con el PDF del informe (URL firmada) | Permanente, salvo un [documento que nadie usa](#documentos-confirmados-que-nadie-usa) |
| `S3_BUCKET_BACKUPS` (`torneria-backups`) | Los dumps diarios de la base | Solo el servicio `backup` | Permanente |

La regla de expiración la carga `storage-init` al arrancar
([`seaweed/init.sh`](../../infrastructure/docker/seaweed/init.sh) y
[`lifecycle-subidas.json`](../../infrastructure/docker/seaweed/lifecycle-subidas.json)).

### Una credencial por servicio

En desarrollo, SeaweedFS tiene tres identidades
([`s3.json.template`](../../infrastructure/docker/seaweed/s3.json.template)):

| Identidad | Puede | La usa | Dónde está |
| --- | --- | --- | --- |
| `backend` | Leer, escribir y listar `archivos` y `subidas` | El backend | `S3_BACKEND_*` en `.env.dev` |
| `backup` | Leer, escribir y listar `backups` | El servicio `backup` | `S3_BACKUP_*` en `.env.storage.dev` |
| `admin` | Todo | Solo `storage-init`, para configurar los buckets | `S3_ADMIN_*` en `.env.storage.dev` |

Las de `backup` y `admin` están en un archivo aparte porque el backend carga `.env.dev` entero y no tiene que verlas.
El backend **no puede leer los backups**: un `AccessDenied` sobre ese bucket con su credencial es lo esperado.

En producción no va a haber claves: el SDK toma los permisos del IAM Role de la EC2 (por eso
`S3_BACKEND_ACCESS_KEY` y `S3_BACKEND_SECRET_KEY` van las dos o ninguna).

---

## 2. El ciclo de un archivo

Los bytes **nunca pasan por la API**: el navegador los sube directo al almacenamiento con una URL firmada, y el
backend solo verifica y copia.

```mermaid
sequenceDiagram
    participant N as Navegador
    participant A as API (quoting → files)
    participant S as subidas
    participant D as archivos

    N->>A: POST …/documents (nombre, tipo, tamaño)
    A-->>N: registro sin confirmar + upload (url, headers, expiresAt)
    N->>S: PUT <url> con los headers que dio la API
    N->>A: POST …/documents/{fileId}/confirm
    A->>S: ¿está el objeto y mide lo declarado?
    A->>D: copia a una clave propia del intento
    A-->>N: archivo confirmado
    Note over S: lo que nadie confirmó se borra a las 24 h
```

1. **Pedir la subida.** El subsistema dueño de la entidad (hoy, `quoting` para las solicitudes) valida la entidad y
   el archivo, y le pide a `files` que lo registre. `files` crea el registro **sin confirmar** y firma una URL de
   `PUT` sobre el bucket de subidas.
2. **Subir.** El navegador hace el `PUT` a esa URL, con los headers que le dio la API.
3. **Confirmar.** El dueño vuelve a validar su entidad y `files` comprueba que el objeto esté en `subidas` y que su
   tamaño coincida con el declarado. Si coincide, lo **copia** a `archivos` (la copia la hace el almacenamiento: el
   contenido no pasa por el backend) y marca el registro como confirmado. Si el tamaño no coincide, borra lo subido
   y el registro, y responde el error.
4. **Limpieza.** Un registro que nadie confirmó se elimina, con su objeto, entre las 24 y las 25 horas de creado
   (tarea programada de `files`, cada hora). Además, la regla del bucket borra a 1 día cualquier objeto de `subidas`.

Por qué se copia en lugar de usar lo subido: la URL de subida puede seguir vigente después de confirmar, y así un
`PUT` posterior no cambia el archivo confirmado. Un archivo confirmado **no se modifica**: si cambia, se sube uno
nuevo.

### Documentos confirmados que nadie usa

El documento de una orden de compra se sube **antes** de registrarla (§3.16 del contrato vigente), así que puede
quedar confirmado sin que ninguna orden lo use. Una tarea de `quoting` (`PurgeUnusedPurchaseOrderDocuments`, cada
hora) lo elimina entre las 24 y las 25 horas de confirmado.

- **Quién hace qué.** `quoting` sabe qué documentos usa una orden; `files` busca los candidatos y los borra
  (`PurgeUnusedFiles`).
- **Qué se borra.** La copia de `archivos`, los derivados, lo que haya quedado en `subidas` y el registro.
- **Qué se conserva.** El que usa una orden y el que alguien descargó: la auditoría de descargas no se puede borrar
  (D-89).
- **Si a la vez se registra la orden.** El registro bloquea el documento con `HoldFile` dentro de su transacción. La
  limpieza primero lo reserva (`is_active = false`), vuelve a preguntar si se usa y recién entonces borra. Si la
  reserva llegó antes, el registro rechaza el `documentId`.
- **Si falla un borrado.** Ese documento queda reservado, los demás se borran igual y la corrida siguiente lo termina.

### Claves y vencimientos

| Qué | Valor | Dónde se define |
| --- | --- | --- |
| Clave en `subidas` | `files/<id>/original` | `StoredFile.create` ([stored-file.entity.ts](../../backend/src/subsystems/files/core/domain/entities/stored-file.entity.ts)) |
| Clave en `archivos` | `files/<id>/<intento>/original`: cada intento de confirmación copia a una clave propia y el registro guarda la del que gana | `StoredFile.keptKeyFor` (mismo archivo) |
| Clave en `archivos` de un archivo que genera el sistema | `generated/<id>/original`, con un `<id>` propio de la clave (no es `file.id`) | `ReserveGeneratedFile` ([reserve-generated-file.use-case.ts](../../backend/src/subsystems/files/core/application/use-cases/reserve-generated-file.use-case.ts)) |
| Vigencia de la URL de escritura de un archivo generado | 10 minutos, contra la dirección interna | `WRITE_URL_SECONDS` (mismo archivo) |
| Vigencia de la URL de subida | 30 minutos | `StoredFile.UPLOAD_URL_SECONDS` |
| Plazo para confirmar | 24 horas | `StoredFile.UNCONFIRMED_RETENTION_HOURS` |
| Plazo para usar el documento de una orden de compra | 24 horas desde la confirmación | `PurchaseOrderDocumentPolicy.UNUSED_RETENTION_HOURS` ([purchase-order-document-policy.ts](../../backend/src/subsystems/quoting/core/domain/purchase-order-document-policy.ts)) |
| Vigencia de la URL de la miniatura | 1 hora | `THUMBNAIL_TTL_SECONDS` ([file-view.ts](../../backend/src/subsystems/files/core/application/use-cases/file-view.ts)) |
| Clave de los derivados | `derivatives/<id>/thumbnail.png`, `derivatives/<id>/preview.<pdf\|glb\|ext>` y `derivatives/<id>/printable.pdf`; los escribe el conversor | `StoredFile.previewTargets` (mismo archivo) |
| Vigencia de la URL de la vista web y del PDF imprimible | 1 hora | `PREVIEW_URL_TTL_SECONDS` (`file-view.ts`) |
| Vigencia de la URL de descarga del original | 5 minutos | `DOWNLOAD_URL_TTL_SECONDS` (`file-view.ts`) |
| Expiración del bucket de subidas | 1 día | [`lifecycle-subidas.json`](../../infrastructure/docker/seaweed/lifecycle-subidas.json) |

`<id>` es el UUID del registro (`file.id`). Los valores salen del código: si cambian, manda el archivo citado.

---

## 3. En el backend

### Solo `files` habla con el almacenamiento

- El contenido se maneja **únicamente** por el puerto `FileStoragePort`
  ([file-storage.port.ts](../../backend/src/subsystems/files/core/domain/ports/file-storage.port.ts)). Ningún otro
  subsistema importa el SDK de AWS ni conoce los buckets.
- La implementación es `S3FileStorageAdapter`
  ([s3-file-storage.adapter.ts](../../backend/src/subsystems/files/infrastructure/external/s3-file-storage.adapter.ts)).
  Usa **dos clientes** de S3 (`S3ClientFactory`): uno para lo que hace el backend (consultar, copiar, borrar) y otro
  solo para firmar las URL que abre el navegador, porque los dos no ven el almacenamiento en la misma dirección y la
  firma incluye el host ([§5](#5-configuración)).
- Las llamadas al almacenamiento van **fuera de una transacción**, como toda llamada a un servicio externo
  ([backend.md](backend.md#archivos)).
- El [conversor de vistas previas](../../services/file-converter/README.md) es el otro proceso que lee y escribe:
  no tiene credenciales ni conoce los buckets, solo usa las URL firmadas que le pasa `files`.

### Archivos que genera el sistema

El PDF del informe de cotización no pasa por `subidas`: se escribe directo en `archivos`. `files` exporta para eso
`ReserveGeneratedFile` (clave y URL de escritura), `RegisterGeneratedFile` (lo registra ya confirmado),
`SignGeneratedFileUrl` (URL para verlo) y `DiscardGeneratedFile` (borra el que no se llegó a registrar). El ejemplo
es `FilesReportFilesAdapter`
([files-report-files.adapter.ts](../../backend/src/subsystems/quoting/infrastructure/acl/files-report-files.adapter.ts)).

### Si tu historia tiene archivos

`files` no tiene un alta genérica. El subsistema dueño de la entidad:

1. Valida su entidad: que exista, que admita archivos y el permiso.
2. Llama a los casos de uso que exporta `files` (`RegisterFileUpload`, `ConfirmFileUpload`, `ListConfirmedFiles`,
   `GetFileViews`, `LinkFilesToPart`) desde un adaptador de su `infrastructure/acl/`, detrás de un puerto propio.
3. Si el archivo puede quedar confirmado sin que nada lo use, programa su limpieza con `PurgeUnusedFiles` y, al
   empezar a usarlo, lo bloquea con `HoldFile` ([cómo funciona](#documentos-confirmados-que-nadie-usa)).

El ejemplo a seguir es `FilesRequestDocumentsAdapter`
([files-request-documents.adapter.ts](../../backend/src/subsystems/quoting/infrastructure/acl/files-request-documents.adapter.ts)):
implementa el puerto `RequestDocuments` de `quoting` y traduce entre la solicitud y el dueño del archivo
(`entityType: 'QUOTE_REQUEST'`, `entityId`). El controller del dueño arma el `upload` de la respuesta y le agrega
`method: 'PUT'`.

### Sin almacenamiento configurado

`FileStorageFactory` elige el adaptador al arrancar según `STORAGE_DRIVER`. El único valor es `s3`: usa S3 y la
validación del entorno exige las variables.

- **En producción** `STORAGE_DRIVER=s3` es obligatoria: sin ella el backend **no arranca** y la validación lo dice
  (fail fast, AUD-13). Antes arrancaba con una advertencia en el log y fallaba con el primer archivo.
- **En dev y test**, sin definir, usa `UnconfiguredFileStorageAdapter`: la aplicación arranca, las consultas
  responden sin miniatura (`thumbnailUrl: null`) y **subir, confirmar o borrar falla** con "El almacenamiento de
  archivos no está configurado". Si ves ese error, te falta `STORAGE_DRIVER=s3` o SeaweedFS no está levantado.

No hay almacenamiento local: `STORAGE_DRIVER=local` no pasa la validación.

---

## 4. En el frontend

- La subida son tres llamadas: pedir la subida a la API, subir el contenido y confirmar. El segundo paso es igual
  para todas las features: `uploadToSignedUrl(upload, file)` de `@/shared/api/signedUpload`
  ([frontend-shared.md](frontend-shared.md)).
- Ese `PUT` va **con los headers que devolvió la API y ninguno más**: el `Content-Type` está firmado, así que si
  no coincide con el que se declaró, el almacenamiento rechaza la subida. Tampoco lleva `Authorization` ni cookies.
- El navegador habla directo con el almacenamiento, así que el origen de la página tiene que estar en
  `S3_CORS_ORIGINS` (en dev: `http://localhost` y `http://localhost:5173`). Un error de CORS en el `PUT` es eso.
- **Las URL firmadas no se guardan**: cada respuesta trae URL nuevas y vencen (la de la miniatura, en una hora).
  Se usan las de la última respuesta.
- Con los mocks, la URL de subida apunta a un host ficticio, `https://mock-storage.local`, que también responde MSW
  ([frontend-mocks.md](frontend-mocks.md)). No hace falta SeaweedFS para trabajar con mocks.

---

## 5. Configuración

La tabla completa de variables está en el [README de Docker](../../infrastructure/docker/README.md) y los valores de
ejemplo, en `infrastructure/docker/.env.example` y `.env.storage.example`. Las que más confunden:

| Variable | Para qué | En dev |
| --- | --- | --- |
| `S3_ENDPOINT` | Dónde se conecta el **backend** | `http://seaweed:8333` (el nombre del servicio en la red de Docker) |
| `S3_PUBLIC_ENDPOINT` | El host que va dentro de las URL firmadas, las que abre el **navegador** (miniatura, vista, imprimible y descarga). Las URL que firma el backend para el **conversor** (leer el original, escribir los derivados) usan `S3_ENDPOINT`, porque el conversor está en la red interna. Sin definir, vale lo mismo que `S3_ENDPOINT` | `http://localhost:8333` (el navegador no resuelve `seaweed`) |
| `S3_FORCE_PATH_STYLE` | El bucket va en la ruta (`localhost:8333/bucket/clave`) y no en el subdominio | `true` (SeaweedFS lo necesita; en AWS va sin definir) |
| `S3_REGION` | La pide el SDK | `us-east-1` (SeaweedFS la ignora) |
| `CONVERTER_ALLOWED_HOSTS` | El único `host[:puerto]` al que el **conversor** lee y escribe. Tiene que ser el que llevan las URL que se firman con `S3_ENDPOINT`; si no coincide, responde `400` y el archivo queda sin vista previa | `seaweed:8333` |

Si corrés el backend **fuera de Docker**, `S3_ENDPOINT` es `http://localhost:8333` (ver `backend/.env.example`).

---

## 6. Pruebas

Ninguna prueba usa S3 ni la red:

- **Unitarias:** `InMemoryFileStorage`
  ([in-memory-file-storage.ts](../../backend/src/subsystems/files/infrastructure/persistence/in-memory/in-memory-file-storage.ts)),
  junto a los demás fakes de `files`.
- **Integración:** `FakeFileStorage` reemplaza el puerto con `startTestApp([FILE_STORAGE_OVERRIDE])`. Su método
  `upload(key, sizeBytes)` hace de `PUT` del navegador, y firma las lecturas como `https://files.test/<key>`.
  Para probar los vencimientos, `ageFile` lleva al pasado la creación de un registro y `ageUploadConfirmation`, su
  confirmación (`test/shared/factories/file.factory.ts`).
  Detalle en [pruebas-backend.md](../testing/pruebas-backend.md) y [backend/test/README.md](../../backend/test/README.md).

---

## 7. Probar en local

Con el entorno arriba y `make storage-up`, el almacenamiento queda en `http://localhost:8333`. Para mirar adentro se
usa la AWS CLI desde un contenedor, sin instalar nada. Es la misma imagen que usa `storage-init`:

```sh
docker run --rm --network torneria_torneria-network \
  -e AWS_ACCESS_KEY_ID=<S3_BACKEND_ACCESS_KEY> \
  -e AWS_SECRET_ACCESS_KEY=<S3_BACKEND_SECRET_KEY> \
  -e AWS_DEFAULT_REGION=us-east-1 \
  -e AWS_ENDPOINT_URL=http://seaweed:8333 \
  amazon/aws-cli:2.22.0 s3 ls
```

Las claves son las de tu `infrastructure/docker/.env.dev`. Para otras consultas, cambiá lo que va después de la
imagen:

| Para | Lo que va después de `amazon/aws-cli:2.22.0` |
| --- | --- |
| Listar los buckets | `s3 ls` |
| Listar lo que hay en un bucket | `s3 ls s3://torneria-archivos --recursive --human-readable --summarize` |
| Ver los datos de un objeto (tamaño, tipo) | `s3api head-object --bucket torneria-archivos --key files/<id>/<intento>/original` |
| Ver la regla de expiración de subidas | `s3api get-bucket-lifecycle-configuration --bucket torneria-subidas` |

Para **descargar** un objeto, agregá `-v "${PWD}:/aws"` antes de la imagen (copia en la carpeta donde estás) y usá
`s3 cp s3://torneria-archivos/<clave> ./original`. La clave de un archivo es la columna `s3_key` de la tabla `file`.

Para ver los backups hace falta la credencial `S3_BACKUP_*` de `.env.storage.dev`: con la del backend, el bucket
responde `AccessDenied`.

### Qué pasa con los archivos al resetear

| Comando | La base | El almacenamiento |
| --- | --- | --- |
| `make db-reset` | Vacía y con la semilla | **No se toca**: los objetos quedan huérfanos, sin registro que los nombre. No molestan, pero ocupan espacio |
| `make dev-stop` | Se conserva | Se conserva |
| `make nuke-v` | Se borra | **Se borra** (volumen `seaweed_dev_data`) |

---

## 8. Lo que todavía no existe

- **S3 en producción.** SeaweedFS y los backups existen solo en desarrollo; el despliegue en AWS depende de
  [ADR-009](../decisiones/009-deploy-infrastructure.md).
- **El PDF imprimible.** El backend lo sabe servir, pero el conversor no lo genera (fase 4 de
  [ADR-017](../decisiones/017-cola-y-conversor-de-vistas-previas.md)).
- **Otros dueños de archivos.** Hoy solo `quoting` registra archivos: la documentación de las solicitudes, el
  documento de la orden de compra y el PDF del informe de cotización. `work-orders` todavía no.
- **La aprobación de las decisiones del almacenamiento.** El emulador local, los buckets, las credenciales y los
  vencimientos están en [ADR-024](../decisiones/024-almacenamiento-de-objetos.md), todavía en estado Propuesta.
