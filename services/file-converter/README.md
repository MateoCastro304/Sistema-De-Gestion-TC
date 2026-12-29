# Conversor de vistas previas

Servicio interno que genera la miniatura y la vista web de los archivos que se suben al sistema, y el PDF del
informe de cotización. Lo llama solo el backend, por HTTP y dentro de la red de Docker: `PreviewGeneratorPort` →
`HttpPreviewGeneratorAdapter` (subsistema `files`) y `QuotationReportRenderer` →
`HttpQuotationReportRendererAdapter` (subsistema `quoting`). Las decisiones están en
[ADR-017](../../docs/decisiones/017-cola-y-conversor-de-vistas-previas.md) (cola y conversor) y
[ADR-026](../../docs/decisiones/026-herramientas-del-conversor.md) (herramientas).

La miniatura es un agregado visual: el servicio prioriza gastar poco antes que cubrir los archivos más
grandes.

## API

Escucha en el puerto `8090`.

### `GET /health`

`200 {"status": "ok"}`. Responde también mientras convierte.

### `POST /convert`

```json
{
  "fileId": "c4d8e2f6-9a13-4b57-8c0d-2e4f6a8b0c12",
  "extension": "step",
  "originalUrl": "<URL firmada para leer el original>",
  "thumbnailUploadUrl": "<URL firmada para escribir la miniatura>",
  "previewUploadUrl": "<URL firmada para escribir la vista>",
  "printableUploadUrl": "<opcional: se acepta y no se usa>"
}
```

Respuesta `200`:

```json
{ "previewFormat": "GLB", "thumbnail": true, "printable": false }
```

| Estado | Cuándo | Qué hace el backend |
| --- | --- | --- |
| `200` | La vista quedó subida. Con `thumbnail: false`, sin miniatura | Sin miniatura, el archivo queda sin vista previa |
| `400` | Pedido mal formado, o una URL que no apunta al almacenamiento | Reintenta |
| `422` | El problema es del archivo: dañado, de otro formato, sin nada para mostrar, extensión sin conversor o de más de 52.428.800 bytes | No reintenta: sin vista previa |
| `500` | Se pasó de tiempo o de memoria, o falló una herramienta | Reintenta |
| `502` | No se pudo leer o escribir en el almacenamiento | Reintenta |
| `503` | Hay un trabajo en curso | Reintenta |

El cuerpo de un error es `{"message": "…"}`. Los derivados se suben recién cuando está todo generado, y un
reintento sobrescribe las mismas URL.

### `POST /generate-quotation-report`

El informe de cotización al cliente (CU-20). El backend manda lo que dice el informe, ya calculado, y una URL
firmada donde dejar el PDF; el conversor solo lo maqueta (`app/infrastructure/report_renderer.py`, con
WeasyPrint) y lo sube como `application/pdf`. No pasa por la guarda de un trabajo a la vez.

```json
{ "report": { "number": "COT-123-1", "date": "2026-11-20", "…": "…" }, "uploadUrl": "<URL firmada>" }
```

Respuesta `200`: `{ "sizeBytes": 18234 }`. Errores: `400` (pedido mal formado o URL ajena), `500` (no se
pudo armar el PDF) y `502` (no se pudo subir).

## Formatos

| Extensión | Vista | Miniatura (PNG, hasta 480 px) | Herramientas |
| --- | --- | --- | --- |
| `pdf` | El mismo PDF | Primera página | pypdfium2, Pillow |
| `jpg`, `jpeg`, `png` | La misma imagen | Copia reducida, sin agrandar | Pillow |
| `dxf` | PDF | La hoja | ezdxf, matplotlib |
| `dwg` | PDF | La hoja | `dwg2dxf` (LibreDWG) y lo mismo que DXF |
| `step`, `stp`, `iges`, `igs` | GLB con Draco | Vista isométrica, o la genérica | cascadio, gltf-transform, VTK |
| `stl`, `obj` | GLB con Draco | Vista isométrica, o la genérica | trimesh, gltf-transform, VTK |

SLDPRT no tiene conversor: el backend no lo manda.

**Planos (DXF y DWG).** Si el dibujo armó una hoja, se imprime esa. Si no, se usa el espacio modelo en la
menor hoja A donde entra a escala 1:1 y, si no entra en A0, sobre A0 a una escala normalizada (1:2, 1:5,
1:10…). Sin unidades declaradas se toman milímetros.

**Modelos 3D.** Hasta 10 MB (10.485.760 bytes) la miniatura se dibuja del modelo; por encima es una genérica,
igual para todos, porque dibujar es la etapa que más memoria pide. STEP e IGES de más de 20 MB se mallan con
menos detalle. Si el modelo no se puede dibujar, se responde `thumbnail: false`; si dibujarlo se pasa de
memoria o de tiempo, falla todo el trabajo (`500`).

## Arquitectura

```mermaid
flowchart TD
    BE["Backend<br/>subsistema files"]
    DB[("PostgreSQL<br/>la cola es la tabla file")]
    S3[("S3 / SeaweedFS")]

    subgraph conv["file-converter · red converter-network"]
        API["api<br/>ConvertController"]
        CORE["core<br/>ConvertFile y los pipelines"]
        INFRA["infrastructure<br/>HttpStorage y SubprocessJobRunner"]
        API --> CORE
        CORE -->|"puertos Storage y JobRunner"| INFRA
    end

    BE -->|"toma un pendiente"| DB
    BE -->|"POST /convert con URL firmadas"| API
    BE -->|"POST /generate-quotation-report"| API
    BE -->|"verifica y copia el original"| S3
    INFRA -->|"lee el original y escribe los derivados"| S3
```

El backend decide qué se convierte y cuándo, y reintenta según la respuesta. El conversor no guarda estado ni
conoce la base.

### Los procesos

```mermaid
flowchart TD
    U["uvicorn<br/>siempre encendido"] -->|"un trabajo a la vez"| W["app.worker<br/>se vigilan su tiempo y su memoria"]
    W --> F{"¿Qué formato?"}
    F -->|"imagen, PDF, DXF"| P["convierte en el mismo proceso"]
    F -->|"DWG"| D["dwg2dxf<br/>y sigue como un DXF"]
    F -->|"3D"| R["app.model_worker<br/>lee y escribe un GLB"]
    R --> G["gltf-transform<br/>lo comprime"]
    G --> M{"¿Hasta 10 MB?"}
    M -->|"sí"| V["dibujo de la miniatura<br/>con VTK"]
    M -->|"no"| X["miniatura genérica"]
```

Los lectores son código nativo que procesa archivos de terceros: si uno se cae o se cuelga, muere el
subproceso y el servicio sigue.

### El patrón Strategy

Cada formato es una estrategia (`Pipeline`) y el registro (`PipelineRegistry`) la elige por la extensión. El
servicio lo consulta para rechazar lo que no admite, y el trabajo, para convertir.

```mermaid
classDiagram
    direction TB

    class ConvertFile {
        +execute(request)
    }
    class JobWorker {
        +run(extension, folder)
    }
    class PipelineRegistry {
        +ensure_supports(extension)
        +for_extension(extension) Pipeline
    }
    class Pipeline {
        <<abstract>>
        +convert(source, work_dir) PipelineResult
    }

    ConvertFile --> PipelineRegistry : la admite
    JobWorker --> PipelineRegistry : la elige
    PipelineRegistry o-- Pipeline

    Pipeline <|-- ImagePipeline
    Pipeline <|-- PdfPipeline
    Pipeline <|-- DxfPipeline
    Pipeline <|-- DwgPipeline
    Pipeline <|-- ModelPipeline
    DwgPipeline --> DxfPipeline : pasa a DXF y delega
```

El pipeline 3D es uno solo y se arma por composición: cambia quién lee y quién dibuja.

```mermaid
classDiagram
    direction LR

    class ModelReader {
        <<interface>>
        +to_glb(source, target)
    }
    class GlbCompressor {
        <<interface>>
        +compress(source, target)
    }
    class Renderer {
        <<interface>>
        +render(model, work_dir)
    }

    ModelPipeline --> ModelReader
    ModelPipeline --> GlbCompressor
    ModelPipeline --> Renderer

    ModelReader <|.. IsolatedReader
    ModelReader <|.. CadReader
    ModelReader <|.. MeshReader
    IsolatedReader ..> CadReader : STEP e IGES, en otro proceso
    IsolatedReader ..> MeshReader : STL y OBJ, en otro proceso
    GlbCompressor <|.. GltfTransform
    Renderer <|.. ModelRenderer
    Renderer <|.. GenericThumbnail
```

### Carpetas

| Carpeta | Qué hay |
| --- | --- |
| `app/api/` | El controlador, el pedido y la respuesta, y el paso de cada falla a su código HTTP |
| `app/core/` | La orquestación (`ConvertFile`, y `GenerateReport` para el informe), los errores, los puertos y un pipeline por formato |
| `app/infrastructure/` | El almacenamiento por HTTP, el PDF del informe (`report_renderer.py`, con WeasyPrint), el subproceso vigilado y las herramientas externas |
| `app/worker.py`, `app/model_worker.py` | Los puntos de entrada de los subprocesos |

**Sumar un formato:** una clase `Pipeline` en `app/core/pipelines/`, su entrada en `PIPELINES`
(`app/core/pipelines/__init__.py`) y sus tests. Del lado del backend, la extensión se admite en
`DocumentPolicy` y se clasifica en `StoredFile`.

## Configuración

| Variable | Por defecto | Qué es |
| --- | --- | --- |
| `CONVERTER_ALLOWED_HOSTS` | Obligatoria | `host[:puerto]` del almacenamiento, separados por comas. A ningún otro lado lee ni escribe |
| `CONVERTER_JOB_TIMEOUT_SECONDS` | `90` | Tiempo máximo de un trabajo. Menor que la espera del backend (`FILE_CONVERTER_TIMEOUT_MS`, 2 minutos) |
| `CONVERTER_JOB_MEMORY_MB` | `650` | Memoria máxima del trabajo y sus hijos. Tiene que dejar lugar para el servicio dentro del contenedor |

El backend lo usa si tiene `FILE_CONVERTER_URL`; sin ella, los archivos esperan en `PROCESSING` y el informe de cotización responde `502 REPORT_GENERATION_FAILED`. Los compose
de desarrollo y producción ya definen todo ([guía de Docker](../../infrastructure/docker/README.md)).

## Seguridad

- No tiene credenciales del almacenamiento: solo las URL firmadas de cada pedido, contra los hosts
  permitidos y sin seguir redirecciones. Las URL no se escriben en los logs.
- El contenedor corre sin root, con el sistema de archivos de solo lectura salvo `/tmp`, sin capacidades,
  sin puertos publicados y en una red donde no está la base de datos.
- Los subprocesos no reciben las variables del servicio.
- La red del conversor **no** filtra la salida a internet: la limitación a S3 es la de `CONVERTER_ALLOWED_HOSTS`.

## Consumo de RAM

**Un proceso devuelve su memoria recién cuando termina.** Por eso cada etapa de un 3D tiene el suyo: el pico
de un trabajo es el de la etapa más cara y no la suma. Con un STEP de 10 MB:

```mermaid
sequenceDiagram
    participant S as Servicio
    participant T as Trabajo (solo coordina)
    participant L as Lectura (Python)
    participant C as Compresor (Node)
    participant D as Dibujo (Python + VTK)

    S->>S: descarga el original
    S->>+T: lanza el trabajo y vigila tiempo y memoria
    T->>+L: leer el modelo (260 MB)
    L-->>-T: GLB
    Note over L: termina y libera todo
    T->>+C: comprimir (183 MB)
    C-->>-T: GLB con Draco
    Note over C: termina y libera todo
    alt archivo de hasta 10 MB
        T->>+D: dibujar la miniatura (585 MB)
        D-->>-T: PNG
    else más de 10 MB
        T->>T: usa la miniatura genérica
    end
    T-->>-S: resultado
    S->>S: sube la vista y la miniatura
```

En un solo proceso, la lectura y el dibujo se sumaban: 812 MB de pico con ese mismo archivo.

Así se reparten los 768 MB del contenedor en producción (MB):

```mermaid
pie showData
    title Memoria del contenedor
    "Servicio en reposo" : 41
    "Tope de un trabajo" : 650
    "Margen" : 77
```

`/tmp` es un `tmpfs` sin tamaño máximo: el original y los archivos intermedios también ocupan memoria del
contenedor y el límite por trabajo no los cuenta, así que el margen real es menor.

Cuánto pide cada etapa, en MB:

| Archivo | Lectura | Compresión | Dibujo |
| --- | --- | --- | --- |
| STEP de 10 MB | 260 | 183 | 585 |
| STEP de 20 MB | 431 | 150 a 290 | No se dibuja |
| STEP de 52 MB | 752 | 150 a 290 | No se dibuja |
| IGES de 50 MB | 661 | 150 a 290 | No se dibuja |
| STL de 52 MB | 644 | 150 a 290 | No se dibuja |
| OBJ de 38 MB | 294 | 150 a 290 | No se dibuja |

Las imágenes, los PDF y los planos chicos usan unos 110 MB; un DXF de 50.000 líneas, unos 760. Son mediciones
de cada etapa por separado, con archivos sintéticos, y varían algo entre corridas: lo que entra o no está en
[Límites conocidos](#límites-conocidos).

## Límites conocidos

En producción el contenedor tiene 1 CPU y 768 MB. Medido con esos límites:

| Archivo | Resultado |
| --- | --- |
| Piezas y planos chicos | 2 a 5 s |
| STEP e IGES de 10 MB, STEP de 20 MB | 12 a 15 s |
| STL de 52 MB, OBJ de 38 MB | unos 5 s |
| STEP de 52 MB, IGES de 50 MB, DXF de 50.000 líneas | No entran en memoria: quedan sin vista previa |

Los que no entran se reintentan antes de quedar sin vista previa (unos 21 minutos). Los archivos grandes de
la medición son sintéticos. No se probó con un DWG real de AutoCAD 2010 o posterior, ni la imagen en ARM.

## Desarrollo

Con el entorno de desarrollo, `make dev-up` y `make storage-up` lo levantan. Después de cambiar el código hay
que reconstruir la imagen (`make dev-build`): no monta el código.

Los tests corren dentro de la imagen de test, que trae las herramientas. Desde la raíz del repositorio:

```sh
docker build --target test -t file-converter-test services/file-converter
docker run --rm --network none file-converter-test                                    # lint, formato y tests
docker run --rm --network none file-converter-test pytest tests/unit -q               # solo unitarios
```

La primera construcción compila LibreDWG y tarda varios minutos. En la CI corren en el job `file-converter`,
en los pull requests. `scripts/verificar.mjs` no incluye este servicio.

## Licencias

LibreDWG es GPL-3: se compila desde su fuente y `dwg2dxf` se ejecuta como proceso aparte, sin enlazarse. Si
la imagen se distribuye a terceros, hay que ofrecer su fuente.
