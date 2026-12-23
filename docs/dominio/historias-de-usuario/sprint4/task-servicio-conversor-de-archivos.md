# Task — Servicio conversor de archivos

**Jira:** DTC-291 · **Sprint:** 4

Tarea técnica que construye el servicio que genera las vistas previas de los archivos: la miniatura y la vista para la web de cada plano, foto y modelo 3D. El backend ya tiene la cola, el procesamiento, el adaptador HTTP y los endpoints de lectura (DTC-245); esta tarea agrega el servicio al que ese adaptador llama. Mientras no exista, los archivos confirmados esperan en `PROCESSING` y nadie ve una miniatura.

- Decisión de arquitectura: [ADR-017](../../../decisiones/017-cola-y-conversor-de-vistas-previas.md) (secciones 2 a 6, "Cambios de infraestructura" y "Fases de implementación").
- Contrato de la API: `docs/api-contract/API_CONTRACT_SPRINT_4.md`, sección 3.15 (los derivados que ve el cliente) y D-83 a D-90.
- Cliente del servicio: `HttpPreviewGeneratorAdapter` (`backend/src/subsystems/files/infrastructure/external/http-preview-generator.adapter.ts`).

## Contexto

- El backend **orquesta** y el conversor **ejecuta**: el backend toma un archivo pendiente de la tabla `file`, le pide al conversor que lo convierta y guarda el resultado. El conversor no tiene acceso a la base ni credenciales de S3: lee el original y escribe los derivados con **URL firmadas** que le manda el backend.
- El conversor atiende **un trabajo a la vez** y es **síncrono**: el backend espera la respuesta.
- Va en `services/file-converter/`, al lado de `backend/` y `frontend/`, con su propio `Dockerfile`. Es Python (FastAPI) por el ecosistema de CAD; la compresión Draco usa `gltf-transform` como proceso externo (Node).
- Los archivos son de terceros y se parsean con código nativo (OpenCascade, LibreDWG): un archivo roto no puede tirar abajo el servicio.

## Alcance

Las fases 0 a 3 de ADR-017. El resultado es un servicio que convierte todos los formatos admitidos, salvo SLDPRT y XLSX.

| Fase                        | Contenido                                                                                                                                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **0. Spike**                | Probar con archivos reales de hasta 50 MB (STEP, DWG, miniatura 3D sin pantalla, `gltf-transform`): tiempo y memoria. Define las herramientas definitivas, los límites y la instancia; se registra en un ADR nuevo |
| **1. Servicio y mecanismo** | `GET /health`, `POST /convert`, traducción de errores a HTTP, subproceso con límites, imagen y PDF                                                                                                                 |
| **2. CAD 2D**               | DXF y DWG a PDF                                                                                                                                                                                                    |
| **3. 3D**                   | STEP, STP, IGES, IGS, STL y OBJ a GLB con Draco, y su miniatura                                                                                                                                                    |

## Contrato de `POST /convert` (interno)

El adaptador del backend ya lo cumple: este servicio tiene que respetarlo tal cual.

**Pedido** (JSON):

| Campo                | Qué es                                                                                                          |
| -------------------- | --------------------------------------------------------------------------------------------------------------- |
| `fileId`             | UUID del archivo, para el log                                                                                   |
| `extension`          | Extensión en minúsculas: `pdf`, `dwg`, `dxf`, `step`, `stp`, `iges`, `igs`, `stl`, `obj`, `jpg`, `jpeg` o `png` |
| `originalUrl`        | URL firmada para **leer** el original (`GET`)                                                                   |
| `thumbnailUploadUrl` | URL firmada para **escribir** la miniatura (`PUT`, PNG)                                                         |
| `previewUploadUrl`   | URL firmada para **escribir** la vista para la web (`PUT`)                                                      |
| `printableUploadUrl` | URL firmada para escribir el PDF imprimible (`PUT`). En esta tarea no se usa                                    |

**Respuesta `200`**: `{ "previewFormat": "PDF" | "GLB" | "IMAGE", "thumbnail": true | false, "printable": false }`. `thumbnail` dice si escribió la miniatura (un 3D puede quedar sin miniatura) y `printable` dice si escribió el imprimible.

**Errores** (el backend los distingue por el código):

| Código | Significado                                                                                                     | Qué hace el backend                                                   |
| ------ | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `400`  | Pedido mal formado: falta un campo, un tipo es inválido o una URL es de un host que no es el del almacenamiento | Reintenta (1, 5 y 15 minutos)                                         |
| `422`  | Falla **definitiva**: formato sin conversión o archivo dañado. Cuerpo `{ "message": "..." }` con el motivo      | Pasa el archivo a "sin vista previa" y guarda el motivo; no reintenta |
| `503`  | Ocupado: ya hay un trabajo en curso                                                                             | Reintenta (1, 5 y 15 minutos)                                         |
| `5xx`  | Falla de infraestructura                                                                                        | Reintenta (1, 5 y 15 minutos)                                         |

## Formatos

| Original             | Miniatura                                                        | Vista para la web                 | `previewFormat` |
| -------------------- | ---------------------------------------------------------------- | --------------------------------- | --------------- |
| PDF                  | PNG de la primera página                                         | El mismo PDF                      | `PDF`           |
| DWG, DXF             | PNG                                                              | PDF generado del dibujo, a escala | `PDF`           |
| STEP, STP, IGES, IGS | PNG renderizado (vista isométrica); genérica por encima de 10 MB | GLB comprimido con Draco          | `GLB`           |
| STL, OBJ             | PNG renderizado; genérica por encima de 10 MB                    | GLB                               | `GLB`           |
| JPG, JPEG, PNG       | PNG reducido                                                     | La misma imagen                   | `IMAGE`         |

SLDPRT y XLSX no tienen conversor: el backend no los manda. Si el servicio recibe uno, responde `422`.

- **Miniatura de un modelo 3D:** hasta 10 MB (10.485.760 bytes) inclusive se dibuja del modelo. Por encima, el modelo se convierte igual y lleva una miniatura genérica, la misma para todos, con `thumbnail: true`.
- **Tamaño de la miniatura:** PNG de hasta 480 px en el lado mayor; una imagen más chica no se agranda.
- **PDF de un DWG o DXF:** usa la hoja definida en el dibujo; si no tiene, la menor hoja A donde entre 1:1, o una escala normalizada si supera A0. Un dibujo sin unidades se toma en milímetros.
- **`Content-Type` de los `PUT`:** `image/png` la miniatura; la vista, `application/pdf`, `model/gltf-binary`, `image/png` o `image/jpeg`.

## Requisitos no funcionales

- Cada trabajo corre en un **subproceso con límites de tiempo y de memoria**: si el parser nativo se cae o se pasa de los límites, el servicio sigue vivo y responde el error del trabajo.
- Una **carpeta temporal por trabajo**, borrada siempre al terminar, con éxito o con error.
- El contenedor corre **sin root**, con el sistema de archivos de solo lectura salvo la carpeta temporal, **sin puertos publicados** y en una red propia. El servicio solo usa URL del host del almacenamiento; el filtro de salida de red de la instancia queda a cargo de DevOps.
- Las vistas previas son decorativas y no pueden llevarse la mitad de la instancia: un archivo que no entra en el límite de memoria o de tiempo queda sin vista previa, aunque esté dentro de los 50 MB admitidos (entre los medidos, un STEP de 52 MB, un IGES de 50 MB y un DXF de 50.000 líneas).
- El servicio **no recibe credenciales de S3**: todo el acceso es por las URL firmadas del pedido.
- Reintentar un archivo **sobrescribe** los mismos derivados: el servicio escribe siempre en las URL que recibe y no guarda estado entre pedidos.
- Los logs van por salida estándar (CloudWatch los recoge como los de los demás contenedores) y registran el `fileId`, la extensión, el resultado y el tiempo.
- Un job de CI corre los tests del servicio y construye la imagen (ADR-010).

## Criterios de aceptación

**Escenario 1: Convertir un PDF**

- Dado un PDF de hasta 50 MB,
- Cuando el backend llama a `POST /convert` con su extensión y las URL firmadas,
- Entonces el servicio escribe la miniatura (PNG de la primera página) y una copia del mismo PDF como vista,
    - Y responde `200` con `previewFormat: "PDF"` y `thumbnail: true`.

**Escenario 2: Convertir un plano DWG o DXF**

- Dado un archivo DWG y uno DXF,
- Cuando el backend los manda a convertir,
- Entonces el servicio escribe un PDF del dibujo a escala y su miniatura PNG,
    - Y responde `200` con `previewFormat: "PDF"`.

**Escenario 3: Convertir un modelo 3D CAD**

- Dado un archivo STEP, STP, IGES o IGS,
- Cuando el backend lo manda a convertir,
- Entonces el servicio escribe un GLB comprimido con Draco y una miniatura PNG renderizada en vista isométrica,
    - Y responde `200` con `previewFormat: "GLB"`,
    - Y si el archivo pesa más de 10 MB, la miniatura es la genérica.

**Escenario 4: Convertir una malla**

- Dado un archivo STL u OBJ,
- Cuando el backend lo manda a convertir,
- Entonces el servicio escribe un GLB y una miniatura PNG renderizada,
    - Y responde `200` con `previewFormat: "GLB"`,
    - Y si el archivo pesa más de 10 MB, la miniatura es la genérica.

**Escenario 5: Convertir una imagen**

- Dado un JPG, JPEG o PNG,
- Cuando el backend lo manda a convertir,
- Entonces el servicio escribe un PNG reducido como miniatura y la misma imagen como vista,
    - Y responde `200` con `previewFormat: "IMAGE"`.

**Escenario 6: Modelo 3D sin miniatura**

- Dado un modelo 3D que se convierte a GLB pero cuya miniatura no se puede renderizar,
- Cuando el backend lo manda a convertir,
- Entonces el servicio escribe el GLB y responde `200` con `thumbnail: false`,
    - Y el backend lo deja en "sin vista previa" (no hay miniatura que mostrar).
    - Si, en cambio, dibujar la miniatura se pasa de tiempo o de memoria, el servicio responde `5xx` y el backend reintenta.

**Escenario 7: Archivo dañado**

- Dado un archivo cuyo contenido no corresponde a su extensión o está dañado,
- Cuando el backend lo manda a convertir,
- Entonces el servicio responde `422` con un `message` que dice el motivo,
    - Y no deja derivados a medio escribir.

**Escenario 8: Formato sin conversor**

- Dado un archivo `.sldprt`, `.xlsx` o una extensión que no es de ninguno de los pipelines,
- Cuando el backend lo manda a convertir,
- Entonces el servicio responde `422`.

**Escenario 9: Servicio ocupado**

- Dado que el servicio está convirtiendo un archivo,
- Cuando llega otro pedido,
- Entonces responde `503` sin tocar el trabajo en curso,
    - Y el backend lo reintenta más tarde.

**Escenario 10: Una herramienta se cae o se pasa de los límites**

- Dado un archivo que hace que el parser nativo falle, se cuelgue o supere el tiempo o la memoria del trabajo,
- Cuando el backend lo manda a convertir,
- Entonces el subproceso termina, el servicio responde el error del trabajo (`422` si el parser da error o se cae; `5xx` si se pasa de tiempo o de memoria, o falla la herramienta o el almacenamiento),
    - Y el servicio sigue atendiendo el pedido siguiente,
    - Y la carpeta temporal del trabajo se borra.

**Escenario 11: Reintento**

- Dado un archivo que ya se convirtió y se vuelve a mandar,
- Cuando el servicio lo convierte otra vez,
- Entonces escribe sobre las mismas URL y el resultado es el mismo, sin duplicados.

**Escenario 12: Salud**

- Dado el servicio en marcha,
- Cuando se consulta `GET /health`,
- Entonces responde `200`,
    - Y Compose lo usa como healthcheck.

**Escenario 13: Sin credenciales**

- Dado el contenedor en ejecución,
- Cuando se revisan su configuración y sus variables de entorno,
- Entonces no tiene credenciales de S3 ni acceso a la base,
    - Y corre sin root, sin puertos publicados y con el sistema de archivos de solo lectura salvo la carpeta temporal.

**Escenario 14: De punta a punta con el backend**

- Dado el backend con `FILE_CONVERTER_URL` apuntando al servicio y un archivo confirmado en `PROCESSING`,
- Cuando corre el procesamiento de la cola,
- Entonces el archivo pasa a "listo", con su miniatura y su vista,
    - Y `GET /files/{fileId}/preview` devuelve la URL firmada de la vista y su formato.

**Escenario 15: Un archivo real por formato**

- Dado el conjunto de tests del servicio,
- Cuando corre en CI,
- Entonces cubre un archivo real por cada formato admitido (salvo SLDPRT y XLSX), más un archivo dañado y uno de extensión sin conversor, todos chicos y sin datos de clientes,
    - Y la imagen del servicio se construye en el mismo job.

## Cambios de infraestructura (DevOps)

- Servicio `file-converter` en `infrastructure/docker/docker-compose.yaml`, con `build`, `init: true`, `restart: unless-stopped`, healthcheck sobre `GET /health` y una red propia (`converter-network`), compartida con el backend (y con SeaweedFS en desarrollo). Sin puertos publicados.
- Producción: límite de **1 CPU y 768 MB** (reserva 256 MB), con unos 650 MB por trabajo ([ADR-026](../../../decisiones/026-herramientas-del-conversor.md)). Con este servicio, los límites de producción suman 2048 MB: DevOps tiene que confirmar la instancia.
- Variables del backend: `FILE_CONVERTER_URL` y `FILE_CONVERTER_TIMEOUT_MS` (ya existen en `backend/.env.example`); hay que pasarlas por Compose. Variables del conversor: tiempo máximo y límite de memoria por trabajo.
- El backend firma las URL del conversor contra el endpoint **interno** de S3 (`S3_ENDPOINT`): el conversor está en la red de Docker y no ve el público.
- Monitoreo: cantidad de archivos en `PROCESSING`, antigüedad del más viejo, tasa de "sin vista previa" y memoria del conversor.

## Pendientes

- **Spike (fase 0):** hecho. Las herramientas y los límites están en [ADR-026](../../../decisiones/026-herramientas-del-conversor.md).
- **Tiempos:** los del servicio (máximo por trabajo) tienen que ser menores que el timeout del backend (`FILE_CONVERTER_TIMEOUT_MS`, hoy 2 minutos por defecto) y que el bloqueo de 10 minutos de la cola.
- **Herramientas del repo:** forma de verificar el servicio en `scripts/verificar.mjs`, una regla de código Python en `.claude/rules/` y la actualización de `docs/arquitectura/`; cada una se pide por separado.

**Fuera de alcance:** SLDPRT (queda en "sin vista previa", P-10); el PDF imprimible de los modelos 3D (fase 4 de ADR-017, `printable` queda en `false`); el servicio de generación de PDF de ADR-004; cambios en el backend más allá de pasar las variables por Compose.
