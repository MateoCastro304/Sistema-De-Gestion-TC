# Escenarios — DTC-291 Servicio conversor de archivos (tarea técnica)

Escrito por: analista-spec · 2026-12-22, actualizado 2026-12-23
HU: `docs/dominio/historias-de-usuario/sprint4/task-servicio-conversor-de-archivos.md` (no es una HU)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| Task | `task-servicio-conversor-de-archivos.md` 1-196 | escenarios 1 a 15, contrato de `POST /convert`, formatos, requisitos no funcionales, infraestructura, pendientes |
| Caso de uso | — | La task no cita ningún CU propio |
| Requisitos | `03-requerimientos.md` RNF07 (260-267), RNF17 (333-338) | 50 MB; original sin alteración |
| Máquina de estados | — (contrato 6434-6437, ADR-017 88-94) | `PROCESSING` a `READY` o `NO_PREVIEW`; reintentos; sin regeneración |
| Permisos | Contrato 6482-6491 | lectura de archivos (ya implementada, DTC-245) |
| Contrato | §3.15 (6363-6749), §5.2 (7875-7944), P-09 y P-10 (8489-8490) | derivados, `GET /files/{fileId}/preview`, errores |
| Decisión | `017-cola-y-conversor-de-vistas-previas.md` 25-207 | cola, conversor, contrato interno, infraestructura |
| Decisión (Propuesta) | `026-herramientas-del-conversor.md` 1-99 | herramientas, límites propuestos, mediciones |
| Tarea previa | `sprint3/task-archivos-y-previsualizaciones.md` (DTC-245) | formatos y vistas |
| Arquitectura | `docs/arquitectura/backend.md` 305-328 | 4 intentos en total, sin `FILE_CONVERTER_URL` no se procesa |
| Seguimiento | `inconsistencias-documentales.md` DOC-56 (404-408) | SLDPRT |
| Decisiones del desarrollador | 22 y 23/12/2026, ver "Decisiones del desarrollador" | en las filas se citan como `Dec. n` |

## Decisiones del desarrollador (22 y 23/12/2026)

| # | Decisión |
| --- | --- |
| Dec. 1 | Un 3D sin miniatura queda en "sin vista previa"; no hay plan B con visor. |
| Dec. 2 | `422` si el parser da error o se cae; `5xx` si se pasa de tiempo o memoria, o falla la herramienta o el almacenamiento. |
| Dec. 3 | Pedido mal formado (falta un campo o tipo inválido): `400`, que el backend reintenta. |
| Dec. 4 | `Content-Type` de los `PUT`: `image/png` la miniatura; la vista, `application/pdf`, `model/gltf-binary`, `image/png` o `image/jpeg`. |
| Dec. 5 | Las URL las firma el backend. |
| Dec. 6 | El conversor va en una red propia, compartida con el backend (y SeaweedFS en desarrollo), no en `torneria-network`. Solo acepta URL del host del almacenamiento (otro host: `400`). El filtro de salida de red real queda para DevOps. |
| Dec. 7 | Miniatura PNG de hasta 480 px en el lado mayor, sin agrandar. PDF de DWG/DXF: la hoja definida en el dibujo; si no tiene, la menor hoja A donde entre 1:1, o una escala normalizada si supera A0. |
| Dec. 8 | Archivos de prueba versionados: chicos y sin datos de clientes. |
| Dec. 9 | XLSX y SLDPRT: `422`. |
| Dec. 10 (23/12) | Las vistas previas son decorativas. Textual: «No podemos consumir la mitad de los recursos en una funcionalidad no escencial»; «Para archivos 3D de más de 10MB no generamos previsualizacion pero si realizamos la conversion para que se pueda mostrar»; «Voy con 768 MB, aplicá las etapas separadas». Como se presentó y aprobó: el backend exige miniatura para dejar un archivo listo, así que un 3D (STEP, STP, IGES, IGS, STL, OBJ) de más de 10 MB (10.485.760 bytes) se convierte igual a GLB y sube una miniatura genérica (la misma para todos), con `thumbnail: true`; hasta 10 MB inclusive la miniatura se dibuja del modelo. Contenedor del conversor en producción: 768 MB y 1 CPU (reemplaza el 1 GB); unos 650 MB por trabajo. Lo que no entra en ese límite sigue la Dec. 2 (`5xx`); hoy quedan afuera un STEP de 52 MB, un IGES de 50 MB y un DXF de 50.000 líneas. |

## Escenarios

"Conversor" es el servicio de esta tarea (`POST /convert`, `GET /health`). Las filas 18 a 26 describen
comportamiento del backend ya construido (DTC-245); la task deja fuera de alcance cambiarlo (línea 196).

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | Task esc. 1 | Un PDF de hasta 50 MB | El backend llama a `POST /convert` | Escribe la miniatura (PNG de la primera página) y una copia del mismo PDF como vista | `200` `previewFormat: "PDF"`, `thumbnail: true`, `printable: false` |
| 2 | Task esc. 2 | Un DWG y un DXF | Se mandan a convertir | Escribe un PDF del dibujo a escala y su miniatura PNG | `200` `previewFormat: "PDF"` |
| 3 | Task esc. 3; Dec. 10 | Un STEP, STP, IGES o IGS de hasta 10 MB inclusive | Se manda a convertir | Escribe un GLB comprimido con Draco y una miniatura PNG dibujada del modelo, en vista isométrica | `200` `previewFormat: "GLB"`, `thumbnail: true` |
| 4 | Task esc. 4; Dec. 10 | Un STL u OBJ de hasta 10 MB inclusive | Se manda a convertir | Escribe un GLB y una miniatura PNG dibujada del modelo | `200` `previewFormat: "GLB"`, `thumbnail: true` |
| 5 | Task esc. 5 | Un JPG, JPEG o PNG | Se manda a convertir | Escribe un PNG reducido como miniatura y la misma imagen como vista | `200` `previewFormat: "IMAGE"` |
| 6 | Task esc. 6; Dec. 1; Dec. 10 | Un 3D de hasta 10 MB inclusive que se convierte a GLB pero cuya miniatura no se puede renderizar | Se manda a convertir | Escribe el GLB; el backend lo deja en "sin vista previa", sin visor 3D | `200` `thumbnail: false` |
| 7 | Task esc. 7 | Un archivo dañado o cuyo contenido no corresponde a su extensión | Se manda a convertir | No deja derivados a medio escribir | `422` `{ "message": "<motivo>" }` |
| 8 | Task esc. 8; línea 64; Dec. 9 | Un `.sldprt`, un `.xlsx` o una extensión que no es de ningún pipeline | Se manda a convertir | No se convierte | `422` |
| 9 | Task esc. 9; línea 51 | El servicio está convirtiendo un archivo | Llega otro pedido | No toca el trabajo en curso; el backend reintenta más tarde | `503` |
| 10 | Task esc. 10; línea 68; Dec. 2 | El parser nativo da error o se cae, o el trabajo se cuelga o supera el tiempo o la memoria | Se manda a convertir | El subproceso termina; el servicio sigue atendiendo el pedido siguiente; la carpeta temporal se borra | `422` si el parser da error o se cae; `5xx` si se pasa de tiempo o memoria |
| 11 | Task esc. 11; línea 72 | Un archivo ya convertido | Se vuelve a mandar | Escribe sobre las mismas URL, mismo resultado, sin duplicados, sin estado entre pedidos | `200` igual al anterior |
| 12 | Task esc. 12; ADR-017 100 | El servicio en marcha | `GET /health` | Compose lo usa como healthcheck | `200` |
| 13 | Task esc. 13; líneas 70-71; Dec. 6 | El contenedor en ejecución | Se revisan configuración y variables | Sin credenciales de S3 ni acceso a la base; sin root; sin puertos publicados; solo lectura salvo la carpeta temporal; red propia sin la base (el filtro de salida real es de DevOps) | — |
| 14 | Task esc. 14 | Backend con `FILE_CONVERTER_URL` y un archivo confirmado en `PROCESSING` | Corre el procesamiento de la cola | Pasa a `READY` con miniatura y vista; `GET /files/{fileId}/preview` devuelve URL firmada y formato | `200` `{ fileId, category, previewFormat, url, expiresAt }` |
| 15 | Task esc. 15; línea 74; Dec. 8 | El conjunto de tests del servicio, con archivos de prueba versionados, chicos y sin datos de clientes | Corre en CI | Cubre un archivo real por formato admitido (salvo SLDPRT y XLSX), uno dañado y uno de extensión sin conversor; la imagen se construye en el mismo job | — |
| 16 | RNF07; task línea 24; contrato 6559; Dec. 10 | Un archivo de hasta 50 MB (52.428.800 bytes) de un formato con conversor, cuyo trabajo entra en el límite de memoria | Se manda a convertir | Se convierte; el que no entra sigue la fila 47 | `200` según el formato |
| 17 | RNF17; contrato 6380-6381 | Cualquier archivo convertido | Se descarga | La descarga entrega el original sin alteración, nunca el derivado | — |
| 18 | Task línea 50; ADR-017 91 | Archivo en `PROCESSING` | El conversor responde `422` | Pasa a `NO_PREVIEW`, se guarda el motivo, no se reintenta | — |
| 19 | Task líneas 51-52; ADR-017 92; arquitectura 311; Dec. 3 | Archivo en `PROCESSING` | `503`, `5xx`, timeout o `400` | Se reintenta a 1, 5 y 15 minutos (4 intentos en total); agotados, `NO_PREVIEW` | — |
| 20 | Contrato 6437 (transición ilegal) | Archivo en `READY` o `NO_PREVIEW` | Pasa el tiempo o corre la cola | Los derivados no se regeneran | — |
| 21 | Contrato 6695 (ya implementado) | Sin sesión | `GET /files/{fileId}/preview` | Se rechaza | `401 UNAUTHENTICATED` |
| 22 | Contrato 6482-6491 (ya implementado) | Usuario sin acceso al archivo (rol distinto de `ERP`/`EC`, o `JT` con archivo que no es de una OT) | `GET /files/{fileId}/preview` | El archivo no existe para él | `404 FILE_NOT_FOUND` |
| 23 | Contrato 6528-6529 | `fileId` que no es UUID | `GET /files/{fileId}/preview` | Se rechaza | `400 INVALID_PATH_PARAMETER` |
| 24 | Contrato 6695-6696 | Archivo inexistente | `GET /files/{fileId}/preview` | Se rechaza | `404 FILE_NOT_FOUND` |
| 25 | Contrato 6700 | Archivo en `PROCESSING` (conversor ausente, ocupado o en reintento) | `GET /files/{fileId}/preview` | No hay vista todavía | `409 PREVIEW_NOT_READY` |
| 26 | Contrato 6701-6702 | Archivo en `NO_PREVIEW` (filas 6, 7, 8, y 47 con los reintentos agotados) | `GET /files/{fileId}/preview` | Solo se descarga el original | `409 PREVIEW_NOT_AVAILABLE` |
| 27 | Task líneas 42, 44, 196 | Un pedido con `printableUploadUrl` | Se convierte | No se escribe el imprimible | `200` `printable: false` |
| 28 | Task línea 69; ADR-017 131 | Un trabajo, con éxito o con error | Termina | Su carpeta temporal propia se borra | — |
| 29 | Task línea 73 | Cualquier trabajo | Termina | Log en salida estándar con `fileId`, extensión, resultado y tiempo | — |
| 30 | Task líneas 186, 193 | Variables de tiempo máximo y memoria por trabajo | Se configura el conversor | El tiempo máximo es menor que `FILE_CONVERTER_TIMEOUT_MS` (2 min) y que el bloqueo de 10 min | — |
| 31 | Task línea 184; ADR-017 141; Dec. 6 | `docker-compose.yaml` | Se levanta el entorno | Servicio `file-converter` con `build`, `init: true`, `restart: unless-stopped`, healthcheck, sin puertos, en una red propia compartida con el backend (y SeaweedFS en desarrollo), no en `torneria-network`; el backend depende de él (`service_healthy`) solo si el entorno procesa vistas previas (ADR) | — |
| 32 | Task línea 185; ADR-017 142; Dec. 10 | Compose de producción | Se despliega | Límite de 1 CPU y 768 MB, con unos 650 MB por trabajo (reserva de 512 MB de la task, que la Dec. 10 no menciona) | — |
| 33 | Task línea 186 | El backend en Compose | Se levanta | Recibe `FILE_CONVERTER_URL` y `FILE_CONVERTER_TIMEOUT_MS` | — |
| 34 | Task línea 187; ADR-017 144; Dec. 5 | URLs firmadas para el conversor | El backend las firma | Usan el endpoint interno de S3 (`S3_ENDPOINT`) | — |
| 35 | Task línea 188; ADR-017 149 | El servicio en producción | Se monitorea | Cantidad en `PROCESSING`, antigüedad del más viejo, tasa de `NO_PREVIEW`, memoria del conversor | — |
| 36 | ADR-017 147; task línea 74 | CI | Corre | Un job corre los tests y construye la imagen; el job `docker-build` incluye el servicio | — |
| 37 | Dec. 3 | Un pedido al que le falta un campo o con un tipo inválido | `POST /convert` | No se convierte; el backend reintenta | `400` |
| 38 | Dec. 6 | Un pedido con una URL de un host que no es el del almacenamiento | `POST /convert` | No se acepta | `400` |
| 39 | Dec. 2; task línea 52 | Falla la herramienta o el almacenamiento | Se convierte | Es falla de infraestructura; el backend reintenta | `5xx` |
| 40 | Dec. 4; task líneas 40-41 | Una conversión que escribe derivados | Hace cada `PUT` | Miniatura con `Content-Type: image/png`; vista con `application/pdf`, `model/gltf-binary`, `image/png` o `image/jpeg` según lo que escribe | — |
| 41 | Dec. 7; Dec. 10 | Un archivo de cualquier formato con miniatura, dibujada o genérica | Se genera la miniatura | PNG de hasta 480 px en el lado mayor, sin agrandar un original más chico | — |
| 42 | Dec. 7 | Un DWG o DXF con hoja definida | Se genera el PDF | Usa la hoja definida en el dibujo | — |
| 43 | Dec. 7 | Un DWG o DXF sin hoja definida que entra 1:1 en una hoja A | Se genera el PDF | Usa la menor hoja A donde entre 1:1 | — |
| 44 | Dec. 7 | Un DWG o DXF sin hoja definida que supera A0 | Se genera el PDF | Usa una escala normalizada | — |
| 45 | Dec. 10 | Un STEP, STP, IGES, IGS, STL u OBJ de más de 10 MB (10.485.761 bytes o más) | Se manda a convertir | Escribe el GLB (con Draco en STEP e IGES, como la fila 3) y sube la miniatura genérica, la misma para todos; no la dibuja del modelo; el archivo puede quedar `READY` | `200` `previewFormat: "GLB"`, `thumbnail: true`, `printable: false` |
| 46 | Dec. 10 (borde) | Un 3D de exactamente 10.485.760 bytes | Se manda a convertir | La miniatura se dibuja del modelo, no es la genérica | `200` `thumbnail: true` |
| 47 | Dec. 10; Dec. 2 | Un archivo cuyo trabajo no entra en el límite de memoria (hoy: STEP de 52 MB, IGES de 50 MB, DXF de 50.000 líneas) | Se manda a convertir | El servicio sigue vivo y borra la carpeta temporal; el backend reintenta y, agotados los intentos, queda en `NO_PREVIEW` | `5xx` |

## Respuestas textuales del contrato

Interno (`POST /convert`, task líneas 33-52 y decisiones):

| Status | Cuerpo | Significado | Qué hace el backend |
| --- | --- | --- | --- |
| 200 | `{ "previewFormat": "PDF" \| "GLB" \| "IMAGE", "thumbnail": true \| false, "printable": false }` | Convertido | Guarda el resultado |
| 400 | no especificado | Pedido mal formado (Dec. 3) o URL de otro host (Dec. 6) | Reintenta (Dec. 3) |
| 422 | `{ "message": "..." }` | Falla definitiva | `NO_PREVIEW`, no reintenta |
| 503 | no especificado | Ocupado | Reintenta |
| 5xx | no especificado | Infraestructura, incluye pasarse de tiempo o memoria | Reintenta |

Pedido: `fileId` (UUID), `extension` (minúsculas: `pdf`, `dwg`, `dxf`, `step`, `stp`, `iges`, `igs`, `stl`,
`obj`, `jpg`, `jpeg`, `png`), `originalUrl` (`GET`), `thumbnailUploadUrl` (`PUT`, PNG), `previewUploadUrl`
(`PUT`), `printableUploadUrl` (`PUT`, sin uso).

Público (`GET /files/{fileId}/preview`):

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — |
| 400 | Bad Request | INVALID_PATH_PARAMETER | — | |
| 401 | Unauthorized | UNAUTHENTICATED | — | |
| 404 | Not Found | FILE_NOT_FOUND | — | |
| 409 | Conflict | PREVIEW_NOT_READY | — | |
| 409 | Conflict | PREVIEW_NOT_AVAILABLE | — | |

## Forma del recurso de éxito

Claves, ordenadas alfabéticamente:

- `POST /convert`: `[previewFormat, printable, thumbnail]`
- `GET /files/{fileId}/preview`: `[category, expiresAt, fileId, previewFormat, url]`

## Permisos

- `POST /convert` y `GET /health`: servicio interno, sin puertos publicados; las fuentes no definen autenticación.
- `GET /files/**`, permitidos: `ERP`, `EC`; `JT` solo archivos de una orden de trabajo.
- Denegados: `404 FILE_NOT_FOUND` (no `403`).
- Sin sesión: `401 UNAUTHENTICATED`.

## Datos fijos

- Reintentos: 1, 5 y 15 minutos. Bloqueo de la cola: 10 minutos. Timeout del backend: 2 minutos por defecto.
- Tamaño máximo del original: 52.428.800 bytes.
- Miniatura dibujada del modelo 3D: hasta 10.485.760 bytes inclusive; por encima, la genérica.
- Miniatura: hasta 480 px en el lado mayor.
- Contenedor en producción: 768 MB y 1 CPU; unos 650 MB por trabajo.
- URL de la vista: vence en 1 hora.

## Dudas e inconsistencias

Pendientes:

1. Spike: `ADR-026` lo registra pero está en "Propuesta" (`ADR-026:4`); quedan sin verificar los DWG nuevos y del
   taller, los tiempos en la EC2 y el tamaño de la imagen (`ADR-026:97-98`). `contrato:8489` (P-09) sigue abierto.
2. Caída de `dwg2dxf` o `gltf-transform`: Dec. 2 da `422` si "el parser ... se cae" y `5xx` si "falla la
   herramienta"; `ADR-017:121` los lista como herramientas externas y `ADR-017:130` trata a LibreDWG como código
   que puede caerse con un archivo roto. No está dicho en cuál de los dos casos entra cada uno.
3. DXF o DWG sin unidades: Dec. 7 pide `1:1` en una hoja A y ninguna fuente dice qué unidad asumir.
4. Límites: `ADR-026:44-45` propone 1536 MB por trabajo y un contenedor de 2 GB, a decidir por DevOps
   (`ADR-026:47`); Dec. 10 fija unos 650 MB por trabajo y 768 MB de contenedor.
5. 3D de hasta 10 MB cuyo GLB sale bien pero cuya miniatura se pasa de tiempo o memoria: Dec. 1 y `task:115-117`
   ("no se puede renderizar") dan `200` con `thumbnail: false`; Dec. 2 da `5xx`. `ADR-026:86` dice que hoy se
   pierde también el GLB, y Dec. 10 pide etapas separadas sin decir qué se responde en este caso.

Documentación que las decisiones dejan desactualizada (no se editó):

| Dónde | Qué dice | Decisión |
| --- | --- | --- |
| `task:192`, `ADR-017:174` | Plan B con el visor 3D funcionando | Dec. 1 |
| `task:46-52`, `ADR-017:101` | No figura el `400` | Dec. 3 y 6 |
| `task:144` | `422`/`5xx` sin criterio | Dec. 2 |
| `task:187` | "El conversor firma" | Dec. 5 |
| `task:184`, `ADR-017:141` | Red `torneria-network` | Dec. 6 |
| `contrato:6429`, `contrato:8490` (P-10), `sprint3/task-archivos-y-previsualizaciones.md:95` | SLDPRT a GLB (DOC-56) | Dec. 9 |
| `task:20` | "todos los formatos admitidos, salvo SLDPRT" (falta XLSX) | Dec. 9 |
| `contrato:6429-6430`, `task:60-61`, `task:96`, `task:103`, `sprint3/task-archivos-y-previsualizaciones.md:95-96` | Todo 3D lleva miniatura renderizada del modelo | Dec. 10 (genérica por encima de 10 MB) |
| `task:185`, `ADR-017:142` | Contenedor de 1 CPU y 1 GB | Dec. 10 (768 MB) |
| `task:24`, `ADR-017:142`, `ADR-017:162`, `contrato:6429` | Conversor dimensionado para archivos de 50 MB; 3D a GLB | Dec. 10 (hay archivos dentro del límite que quedan sin vista previa) |
| `ADR-026:44-45`, `ADR-026:86` | 2 GB y 1536 MB; miniatura en el mismo trabajo que la conversión | Dec. 10 |
