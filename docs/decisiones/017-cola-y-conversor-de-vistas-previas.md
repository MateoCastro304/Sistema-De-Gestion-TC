# ADR-017 — Cola de tareas y conversor de vistas previas de archivos

**Fecha:** 2026-12  
**Estado:** Aceptada (18/12/2026)  
**Responsables de la decisión:** Equipo técnico backend y DevOps

---

## Contexto y problema

La tarea DTC-245 ([historia](../dominio/historias-de-usuario/sprint3/task-archivos-y-previsualizaciones.md)) y el contrato vigente (sección 3.15, D-83 a D-86 y D-90) exigen que **el backend prepare las vistas previas al subir un archivo**: por cada original, una miniatura PNG y una vista web (PDF, GLB o la misma imagen). El frontend nunca convierte formatos.

Los navegadores no abren DWG, DXF, STEP ni IGES, y convertirlos es lento (segundos a minutos) y pesado en memoria. No puede hacerse dentro de la petición de confirmación, ni con las herramientas de Node que hoy tiene el backend.

El contrato deja el mecanismo abierto: _«La herramienta de cola y los conversores son decisiones de implementación que requieren un ADR antes de implementarse (P-09)»_. `CLAUDE.md` prohíbe además introducir infraestructura nueva (Redis, colas, brokers) sin un ADR previo.

**Lo que ya existe** (verificado en el repo):

- La tabla `file` ya guarda el estado de la vista previa (`preview_status_id`: `PROCESSING`, `READY`, `NO_PREVIEW`), el formato (`preview_format`), las claves de los derivados (`thumbnail_key`, `preview_key`, `printable_key`), `processing_error` y `processed_at` (`backend/prisma/schema.prisma`, modelo `File`).
- El subsistema `files` ya registra la subida, la confirma y la deja en `PROCESSING`, y tiene una tarea programada (`@nestjs/schedule`) que limpia las subidas sin confirmar.
- El almacenamiento es S3 con dos buckets (`S3_BUCKET`, `S3_BUCKET_UPLOADS`); en desarrollo, SeaweedFS.
- Producción es una instancia EC2 con Docker Compose ([ADR-009](009-deploy-infrastructure.md)). Los límites de memoria actuales suman 1280 MB: backend 512M, postgres 512M, web 256M (`infrastructure/docker/docker-compose.prod.yaml`).
- **No existe ningún servicio Python en el repo.** [ADR-004](004-generate-pdf.md) lo recomienda para el PDF de cotizaciones, pero no está implementado.

## Alcance de este ADR

**Decide:** el mecanismo de cola, dónde corre el trabajo, el lenguaje y la estructura del conversor, su ubicación en el repo y los cambios de infraestructura.

**No decide:**

- La herramienta definitiva por formato (ODA File Converter o LibreDWG, CadQuery, FreeCAD, etc.): lo cierra el spike de la fase 0 y se registra en un ADR posterior (resto de P-09).
- La generación del PDF imprimible de los modelos 3D, que el contrato declara opcional (D-85).

**Decisión de producto ya tomada:** los **SLDPRT no tienen vista previa**. Se guardan, quedan en `NO_PREVIEW` y se descargan (P-10). No pasan por el conversor.

## Alternativas consideradas

### Cola de tareas

| Opción                                                               | Ventajas                                                                                                        | Desventajas                                                                                         |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **A. La tabla `file` como cola** (`SELECT … FOR UPDATE SKIP LOCKED`) | Sin infraestructura nueva. El estado ya está en la tabla. Se prueba con el repositorio en memoria. Volumen bajo | Sirve para un solo tipo de tarea. Reintentos y esperas se implementan a mano (dos o tres columnas)  |
| B. pg-boss (cola sobre PostgreSQL)                                   | Reintentos y esperas resueltos                                                                                  | Dependencia nueva y esquema propio en la base para un solo tipo de tarea                            |
| C. BullMQ + Redis                                                    | Estándar de la industria                                                                                        | Servicio nuevo que operar, sin lugar en la memoria actual de la instancia; excesivo para el volumen |
| D. Amazon SQS                                                        | Gestionada                                                                                                      | Ata el desarrollo local a AWS (hoy se usa SeaweedFS) y suma costo y permisos                        |

### Dónde corre la conversión

| Opción                                                           | Ventajas                                                                                                                                | Desventajas                                                                                            |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| **A. Servicio aparte con API HTTP interna**, que no toca la base | `files` sigue siendo el único dueño de `file` (ADR-014). Un fallo del conversor no tumba la API. Herramientas pesadas fuera del backend | Un contenedor más                                                                                      |
| B. Worker aparte que consulta la base directamente               | Sin scheduler en Nest                                                                                                                   | Un segundo proceso escribe en `file`: rompe el dueño único de la tabla                                 |
| C. Dentro del backend Node                                       | Sin contenedor nuevo                                                                                                                    | Imagen más grande, memoria compartida con la API (límite de 512M), un archivo roto puede tumbar la API |
| D. En el navegador (`occt-import-js`, WebAssembly)               | Sin servidor para el 3D                                                                                                                 | Contradice D-83. Sin miniatura generada. Cada usuario paga la carga                                    |

### Lenguaje del conversor

|                       | Python                                                                         | TypeScript                                                        |
| --------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| DXF a PDF y PNG       | `ezdxf` + `matplotlib`, a escala                                               | Sin equivalente de esa calidad                                    |
| STEP e IGES           | OpenCascade con control del teselado (CadQuery, `cascadio`)                    | `occt-import-js` (WebAssembly): menos control y límite de memoria |
| Mallas                | `trimesh`                                                                      | Disponible, menos maduro                                          |
| PDF a imagen          | `PyMuPDF`                                                                      | Disponible                                                        |
| Compresión Draco      | No hay herramienta madura: se usa `gltf-transform` (Node) como proceso externo | `gltf-transform`, nativo                                          |
| Equipo y herramientas | Segundo lenguaje en el repo                                                    | El mismo del backend                                              |

## Decisión

### 1. La cola es la tabla `file`

Un archivo está en cola cuando su subida está confirmada y su estado de vista previa es `PROCESSING`. No se agrega ninguna infraestructura. Si las órdenes de trabajo suman otros tipos de tarea en segundo plano, se revisa esta decisión (pg-boss es el paso natural) sin cambiar el puerto del dominio.

### 2. El backend orquesta; el conversor ejecuta

Todo el control vive en el subsistema `files`, con la anatomía de [ADR-013](013-arquitectura-interna-backend.md):

| Capa                       | Pieza                                                                                                                                                                                                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `core/domain/ports`        | `PreviewGeneratorPort`: dada la clave del original y los destinos de los derivados, devuelve el resultado o un error tipado (definitivo o reintentable)                                                                        |
| `core/application`         | `ProcessPendingPreviewsUseCase`: toma un archivo pendiente, llama al puerto y lo pasa a `READY` o `NO_PREVIEW`. La entidad ya exige miniatura, vista y formato para `READY`                                                    |
| `infrastructure/scheduler` | Un scheduler hermano del de limpieza, que dispara el caso de uso cada 5 segundos, sin superponer ejecuciones. Además, `ConfirmFileUpload` dispara un intento inmediato (mejor esfuerzo): el sondeo queda como red de seguridad |
| `infrastructure/external`  | `HttpPreviewGeneratorAdapter` hacia el conversor; un fake en memoria para los tests                                                                                                                                            |

El conversor **no tiene acceso a la base ni credenciales de S3**: recibe URLs firmadas para leer el original y escribir cada derivado, y devuelve el resultado. El backend decide las claves de los derivados por extensión (determinísticas: `derivatives/{fileId}/…`), de modo que un reintento sobrescribe y no duplica.

### 3. Toma de la tarea, reintentos y recuperación

- El caso de uso toma un archivo con `FOR UPDATE SKIP LOCKED` y marca `processing_locked_at`. Con varias réplicas del backend, no hay duplicados.
- **Conversor con un trabajo a la vez.** El backend toma un archivo por vez.
- **Dos clases de falla**, que el conversor distingue por código HTTP:
    - `422` (formato sin pipeline o archivo corrupto): falla **definitiva**. El archivo pasa a `NO_PREVIEW` y el error se guarda en `processing_error` y en el log.
    - `5xx`, timeout o `503` ocupado: falla de **infraestructura**. Se reintenta hasta 3 veces con espera creciente (propuesta: 1, 5 y 15 minutos). Agotados los intentos, pasa a `NO_PREVIEW`.
- **Recuperación:** una tarea con `processing_locked_at` vencido (propuesta: 10 minutos, mayor que el tiempo máximo del conversor) se vuelve a tomar. Así, un reinicio del backend a mitad de una conversión no deja el archivo en `PROCESSING` para siempre.
- Los tiempos son propuestas a calibrar con el spike.

### 4. Contrato HTTP del conversor (interno)

| Endpoint        | Para qué                                                                                                                                                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /health`   | Estado, para el healthcheck de Compose                                                                                                                                                                                                                 |
| `POST /convert` | Convierte un archivo. Cuerpo: URL firmada del original, extensión y URLs firmadas de escritura. Respuesta: formato de la vista y derivados escritos. Errores: `400` (pedido mal formado), `422` (definitivo), `503` (ocupado), `5xx` (infraestructura) |

Es **síncrono**: el backend espera la respuesta (con un timeout propio, mayor que el del conversor). Como el backend ya marca el ritmo y toma un archivo por vez, no hace falta una segunda cola dentro del conversor.

### 5. Lenguaje y estructura interna del conversor: Python

Python por el ecosistema de CAD (`ezdxf`, OpenCascade, `trimesh`, `PyMuPDF`), que es donde la conversión es más difícil. El costo es un segundo lenguaje en el repo, contenido detrás de una API HTTP. El paso de compresión Draco se ejecuta con `gltf-transform` como proceso externo, por lo que la imagen incluye Node.

```
services/file-converter/
  app/
    main.py                  # FastAPI: GET /health, POST /convert
    api/                     # esquemas y traducción de errores a HTTP
    core/
      convert.py             # elige el pipeline y arma el resultado
      pipelines/             # image, pdf, dxf, dwg, cad3d, mesh
      result.py              # miniatura, vista, formato
      errors.py              # UnsupportedFormat, CorruptFile, ToolFailed
    infrastructure/
      storage.py             # GET y PUT contra las URLs firmadas
      tools/                 # subprocess: dwg2dxf, gltf-transform
    config.py                # tiempos, memoria, concurrencia
  tests/                     # un archivo real por formato admitido
  Dockerfile
  pyproject.toml
  README.md
```

- Cada **pipeline** es una función `(archivo_local, carpeta_temporal) -> resultado`. Un registro asocia extensión y pipeline: agregar un formato es agregar un archivo y una línea. Una extensión sin pipeline (SLDPRT) responde `422`; el backend ni siquiera la llama, porque la capacidad por extensión se define en el dominio de `files`.
- Cada trabajo corre en un **subproceso con límites de tiempo y de memoria**: OpenCascade y LibreDWG son código C++ que puede caerse con un archivo roto, y eso no debe matar al servicio.
- Carpeta temporal por trabajo, borrada al terminar.

### 6. Ubicación en el repo

`services/file-converter/`, al lado de `backend/` y `frontend/`. Cada servicio tiene su carpeta y su `Dockerfile`; no va dentro de `backend/` (otro lenguaje, otra imagen, otras dependencias) ni en `tooling/` (que es de herramientas de desarrollo). `services/` deja lugar al servicio de PDF de ADR-004 cuando se implemente.

## Cambios de infraestructura (para DevOps)

| Área                                                    | Cambio                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Compose** (`infrastructure/docker/`)                  | Servicio `file-converter` en `docker-compose.yaml` (base), con su `build`, `init: true`, `restart: unless-stopped`, healthcheck sobre `GET /health` y una red propia (`converter-network`), compartida con el backend (y SeaweedFS en desarrollo). **Sin puertos publicados.** El backend depende de él (`service_healthy`) solo si el entorno procesa vistas previas |
| **Recursos de producción** (`docker-compose.prod.yaml`) | Límite: **1 CPU y 768 MB** de memoria (reserva 256M), con unos 650 MB por trabajo ([ADR-026](026-herramientas-del-conversor.md)). Con los límites actuales, el total pasa de 1280 MB a 2048 MB, más el sistema y Docker: DevOps tiene que confirmar la instancia                                                                                                      |
| **Variables de entorno**                                | Backend: URL interna del conversor (`FILE_CONVERTER_URL`), timeout y reintentos. Conversor: tiempos máximos y límite de memoria por trabajo. **El conversor no recibe credenciales de S3**                                                                                                                                                                            |
| **S3 y URLs firmadas**                                  | El backend firma las URLs del conversor con el endpoint **interno** de S3 (`S3_ENDPOINT`) y las del navegador con el público (`S3_PUBLIC_ENDPOINT`): el conversor está en la red de Docker y no ve el endpoint público. CORS con `Range` ya es requisito de D-84. Los derivados se guardan en el bucket de archivos bajo `derivatives/`                               |
| **Imagen**                                              | Python base slim, LibreDWG (`dwg2dxf`), Node con `gltf-transform`, y las librerías del sistema para el render sin pantalla (OSMesa o EGL). Imagen estimada: grande (cientos de MB) por OpenCascade                                                                                                                                                                    |
| **Seguridad**                                           | Los archivos son de terceros y se parsean con código nativo. El contenedor corre **sin root**, con sistema de archivos de solo lectura salvo la carpeta temporal, sin puertos publicados. El servicio solo usa URL del host del almacenamiento; el filtro de salida de red de la instancia queda a cargo de DevOps                                                    |
| **CI** ([ADR-010](010-continuous-integration.md))       | Un job que corre los tests del conversor y construye la imagen; el job `docker-build` incluye el servicio nuevo                                                                                                                                                                                                                                                       |
| **Despliegue**                                          | La imagen se construye y se actualiza junto con el resto de los contenedores en la instancia                                                                                                                                                                                                                                                                          |
| **Monitoreo**                                           | Los logs del conversor van a CloudWatch como los de los demás contenedores. Métricas a observar: cantidad de archivos en `PROCESSING`, antigüedad del más viejo, tasa de `NO_PREVIEW` y uso de memoria del conversor                                                                                                                                                  |
| **Pruebas** (`docker-compose.test.yaml`)                | El entorno de tests E2E puede usar el conversor real o un fake del puerto; se define en la implementación                                                                                                                                                                                                                                                             |

## Cambios en el repo y en el esquema

- **Esquema** (la migración la genera y la aplica el desarrollador): en `file`, `processing_attempts` (entero, 0 por defecto), `processing_locked_at` (timestamp, nulo) y `next_attempt_at` (timestamp, nulo), más un índice parcial sobre los archivos pendientes. No cambian las tablas de otros subsistemas.
- **Backend:** los puertos, el caso de uso, el scheduler y el adaptador de la sección 2; `ConfirmFileUpload` dispara el primer intento.
- **Herramientas del repo:** una forma de verificar el conversor en `scripts/verificar.mjs` (hoy solo cubre backend y frontend), una regla en `.claude/rules/` para código Python y la actualización de `docs/arquitectura/`. Cada una se pide por separado cuando llegue su paso.

## Fases de implementación

| Fase             | Contenido                                                                                                                   | Resultado                                                                             |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **0. Spike**     | Probar con archivos reales: STEP de 50 MB (tiempo y memoria), DWG a PDF, miniatura 3D sin pantalla, `gltf-transform`. Medir | Define la instancia, los límites y los conversores definitivos; se registra en un ADR |
| **1. Mecanismo** | Esquema, puertos, caso de uso, scheduler, fake del conversor, contenedor con imagen y PDF                                   | Todo el flujo de estados funciona y se puede probar de punta a punta                  |
| **2. CAD 2D**    | DXF y DWG a PDF                                                                                                             | Planos 2D con vista previa                                                            |
| **3. 3D**        | STEP, STP, IGES, IGS, STL y OBJ a GLB con Draco, y su miniatura                                                             | Modelos 3D con vista previa                                                           |
| **4. Opcional**  | PDF imprimible de los 3D (D-85)                                                                                             | Si el negocio lo pide                                                                 |

## Riesgos

| Riesgo                                                                  | Mitigación                                                                                                                                       |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| La memoria de la instancia no alcanza para un STEP grande               | Spike en la fase 0; un trabajo por vez; límite por trabajo; ajustar la instancia antes de la fase 3                                              |
| Un archivo malicioso o roto explota un parser nativo                    | Subproceso con límites, contenedor sin privilegios y con red mínima, conversor sin acceso a la base ni credenciales                              |
| La miniatura 3D sin pantalla no funciona en el contenedor               | Se probó en el spike y funciona con EGL ([ADR-026](026-herramientas-del-conversor.md)). Un modelo que no se puede dibujar queda sin vista previa |
| Licencias: LibreDWG es GPL; ODA File Converter limita la redistribución | LibreDWG se ejecuta como proceso aparte, sin enlazarse. La licencia de ODA se revisa antes de elegirlo                                           |
| El conversor cae y se acumulan archivos en `PROCESSING`                 | Reintentos, recuperación por `processing_locked_at` y la métrica de antigüedad del más viejo                                                     |
| Dependencia de un segundo lenguaje                                      | Detrás de una API HTTP chica y con tests por formato; se puede reemplazar sin tocar el backend                                                   |

## Consecuencias

**Beneficios:**

- Ninguna infraestructura de mensajería nueva: sin Redis ni broker.
- `files` conserva el dueño único de `file`; el conversor es un servicio sin estado y sin secretos.
- Un conversor caído no afecta a la API, y la descarga del original funciona siempre.
- El mecanismo no depende de las herramientas concretas: se pueden cambiar sin tocar el backend.

**Costos y compromisos:**

- Un contenedor más y, probablemente, una instancia más grande.
- Un segundo lenguaje y una imagen pesada que mantener.
- La cola en la tabla no escala a muchos tipos de tarea; se revisa cuando aparezca el segundo.
- Hay un retraso de unos segundos entre confirmar y ver la miniatura, que el frontend cubre con su consulta periódica.

## Referencias y pendientes

- [Historia DTC-245](../dominio/historias-de-usuario/sprint3/task-archivos-y-previsualizaciones.md), contrato vigente sección 3.15, D-83 a D-90, P-09, P-10.
- [ADR-004](004-generate-pdf.md) (servicio Python de PDF), [ADR-009](009-deploy-infrastructure.md) (infraestructura), [ADR-010](010-continuous-integration.md) (CI), [ADR-013](013-arquitectura-interna-backend.md), [ADR-014](014-subsistemas.md) (dueño de `file`), [ADR-015](015-archivos-de-cotizacion.md).

**Preguntas para DevOps:**

1. ¿Cuál es el tipo de instancia actual y es viable pasar a una de 4 GB o más?
2. ¿Aceptan un servicio Python más en la instancia, con la imagen pesada que implica?
3. ¿Cómo se actualizan hoy las imágenes en el despliegue, y alcanza para sumar el servicio sin cambios en el proceso?
4. ¿Hay alguna restricción de salida de red para el contenedor (solo S3)?

**Pendientes del equipo:** la herramienta definitiva por formato (fase 0) y el PDF imprimible de los 3D (fase 4).
