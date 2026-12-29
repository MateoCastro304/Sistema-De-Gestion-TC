# ADR-024 — Almacenamiento de objetos

**Fecha:** 2026-12
**Estado:** Propuesta
**Responsables de la decisión:** Equipo técnico

---

## Contexto y problema

Los archivos del sistema (PDF de las solicitudes, planos, fotos, modelos 3D) se guardan en un almacenamiento de
objetos y la base guarda solo su registro ([ADR-009](009-deploy-infrastructure.md), [ADR-014](014-subsistemas.md#subsistema-files)).
[ADR-015](015-archivos-de-cotizacion.md) fija que el navegador sube el contenido directo con una URL firmada y que
las subidas sin confirmar se limpian a las 24 horas.

Lo que quedó sin decisión escrita es lo que se armó para que eso funcione:

- qué se usa como S3 en desarrollo;
- cuántos buckets hay y qué guarda cada uno;
- qué credencial usa cada servicio;
- cuánto duran las URL firmadas, cómo se arman las claves y cómo se configura el host que va en la firma.

Hoy eso está en el código y en `infrastructure/docker/seaweed/`, sin el porqué. Esta decisión lo registra y fija
lo que va a necesitar producción.

## Alternativas consideradas

### Emulador de S3 para desarrollo

| Alternativa | Por qué no |
| --- | --- |
| **MinIO** | Por la licencia: es AGPL y en 2025 dejó de publicar binarios e imágenes de la edición comunitaria |
| **LocalStack** | Emula muchos servicios de AWS y solo hace falta S3. Además, parte de sus funciones son pagas |
| **SeaweedFS** | Elegido (ver la decisión) |

## Decisión

### 1. SeaweedFS como S3 en desarrollo

En desarrollo, el almacenamiento es **SeaweedFS** en modo `mini`, en el contenedor `seaweed` (perfil `storage`). La
imagen está fijada por digest y el puerto `8333` solo escucha en `127.0.0.1`. Se eligió porque cubre lo que el
sistema usa de S3: una identidad por credencial con permisos por bucket, CORS y reglas de expiración.

El backend no sabe con qué habla: usa el SDK de AWS contra `S3_ENDPOINT`, así que el mismo adaptador sirve para
SeaweedFS y para S3. Las pruebas no usan ninguno de los dos: reemplazan `FileStoragePort` por un fake en memoria.

### 2. Tres buckets

| Bucket | Qué guarda | Quién escribe | Cuánto dura |
| --- | --- | --- | --- |
| Subidas (`S3_BUCKET_UPLOADS`) | Lo que sube el navegador, antes de confirmarse | El navegador, con una URL firmada | **Expira al día**, por una regla del bucket |
| Archivos (`S3_BUCKET`) | La copia definitiva de cada archivo confirmado | Solo el backend, al confirmar | Permanente |
| Backups (`S3_BUCKET_BACKUPS`) | Los dumps de la base | Solo el servicio de backup | Lo fija la política de backups |

- **El navegador solo escribe en subidas.** Al confirmar, el backend copia el objeto a archivos. Lo que se suba
  después a la misma URL no cambia el archivo confirmado.
- **Lo subido no se borra al confirmar.** La regla del bucket lo elimina al día.
- **La limpieza tiene dos mecanismos y se mantienen los dos.** La tarea programada de `files` (ADR-015) elimina el
  registro sin confirmar y su objeto. La regla del bucket es la red de seguridad: borra el objeto aunque la tarea
  falle o el registro ya no exista.
- **Backups:** este ADR fija solo que tienen un bucket y una credencial propios. La frecuencia, la retención y la
  recuperación son de la política de backups (hoy, en [ADR-009](009-deploy-infrastructure.md)).

### 3. Una credencial por servicio

Cada servicio tiene su propia identidad y solo puede tocar sus buckets:

| Identidad | Puede | Desarrollo | Producción |
| --- | --- | --- | --- |
| Backend | Archivos y subidas | `S3_BACKEND_*` en `.env.dev` | **IAM Role de la EC2, sin claves** |
| Backup | Backups | `S3_BACKUP_*` en `.env.storage.dev` | A definir con la política de backups |
| Admin | Todo: configura los buckets | `S3_ADMIN_*` en `.env.storage.dev`, solo para `storage-init` | No existe: los buckets se configuran desde AWS |

Las credenciales de backup y admin van en un archivo aparte porque el backend carga `.env.dev` entero y no tiene que
verlas. `S3_BACKEND_ACCESS_KEY` y `S3_BACKEND_SECRET_KEY` van las dos o ninguna; sin ninguna, el SDK usa el IAM Role.

**Política mínima del backend en producción:**

| Bucket | Acciones |
| --- | --- |
| Subidas | `s3:PutObject` (firma la URL de subida), `s3:GetObject` (consulta y copia), `s3:DeleteObject`, `s3:ListBucket` |
| Archivos | `s3:PutObject` (copia), `s3:GetObject` (consulta y URL de lectura), `s3:DeleteObject`, `s3:ListBucket` |

`s3:ListBucket` es necesario: sin ese permiso, S3 responde `403` en lugar de `404` cuando un objeto no existe, y el
backend tomaría como error lo que es "todavía no se subió".

### 4. URL firmadas y host público

| Qué | Vigencia |
| --- | --- |
| URL de subida (`PUT`) | 30 minutos. El `Content-Type` va firmado: la subida tiene que mandar el que se declaró |
| URL de lectura (miniatura) | 1 hora |

- **Dos endpoints.** `S3_ENDPOINT` es donde se conecta el backend y `S3_PUBLIC_ENDPOINT`, el host que va dentro de
  las URL firmadas. Se separan porque la firma incluye el host y el navegador no resuelve los nombres internos de
  Docker. En producción, sin `S3_PUBLIC_ENDPOINT`, valen lo mismo.
- **Path style** (`S3_FORCE_PATH_STYLE=true`) solo con SeaweedFS. En AWS va sin definir.
- **CORS:** solo los orígenes de la aplicación pueden subir y leer directo. En desarrollo, `S3_CORS_ORIGINS`; en
  producción, la configuración CORS de cada bucket.
- Las URL **no se guardan**: cada respuesta de la API trae URL nuevas.

### 5. Claves

| Bucket | Clave |
| --- | --- |
| Subidas | `files/<id>/original` |
| Archivos | `files/<id>/<intento>/original` |

`<id>` es el UUID del registro. Cada intento de confirmación copia a una clave propia y el registro guarda la del
que gana: así ningún otro intento, reemplazo o limpieza sobrescribe ni borra la copia de un archivo confirmado. Un
archivo confirmado no se modifica; si cambia, se sube uno nuevo.

### 6. Producción

Los buckets de producción son privados, con el bloqueo de acceso público de AWS activado. Solo se accede a ellos
con URL firmadas o con el IAM Role del backend. En AWS hay que replicar lo que en desarrollo hace `storage-init`: la
regla de expiración de subidas y el CORS de los dos buckets.

## Consecuencias

- Desarrollo y producción usan el mismo adaptador. Solo cambian la configuración y las credenciales.
- El backend no pasa bytes: no necesita memoria ni ancho de banda para los archivos. Como la URL firmada no limita
  el tamaño, el backend lo valida al registrar la subida y lo compara con lo que llegó al confirmar.
- Un servicio comprometido solo expone sus buckets. El backend no puede leer ni borrar los backups.
- Con dos mecanismos de limpieza, un objeto de subidas puede quedar hasta un día después de que se borró su registro.
  Ocupa espacio, pero no se ve.
- `make db-reset` deja en archivos objetos sin registro. En desarrollo se aceptan; `make nuke-v` los borra.
- **Pendiente para producción:** crear los buckets, la regla de expiración, el CORS y la política IAM. Depende de
  ADR-009.

## Referencias

- [ADR-009](009-deploy-infrastructure.md) (S3 en producción), [ADR-014](014-subsistemas.md#subsistema-files)
  (subsistema `files`) y [ADR-015](015-archivos-de-cotizacion.md) (subida directa y limpieza).
- Configuración en desarrollo: [`infrastructure/docker/seaweed/`](../../infrastructure/docker/seaweed/) y la tabla
  de variables del [README de Docker](../../infrastructure/docker/README.md).
- Cómo se usa: [guía de almacenamiento](../arquitectura/almacenamiento.md).
- Auditoría DevOps: AUD-43 y el Anexo G
  ([auditoria-devops.md](../seguimiento/devops/auditoria-devops.md)).
