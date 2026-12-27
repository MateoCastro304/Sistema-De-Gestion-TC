# Progreso — DTC-291 Servicio conversor de archivos (task técnica, backend)

Estado: cerrada
Plan aprobado: sí (22/12/2026)
Rama: feature/back-preview
HU: `docs/dominio/historias-de-usuario/sprint4/task-servicio-conversor-de-archivos.md` (Jira: DTC-291, subtarea de DTC-245; no es una HU)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md` (§3.15; D-83 a D-90)

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests de integración quedan reservados al autor-tests (hook guardia, G10).
-->

## Pasos

La task es un servicio Python en `services/file-converter/`: los pasos son por capa del servicio. Rutas `app/…` y `tests/…` bajo esa carpeta. «Pytest» es `docker build --target test` y `docker run` de esa imagen (`verificar.mjs` no cubre `services/`).

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Spike (fase 0): probar herramientas, medir tiempo y memoria, registrar la decisión | `.tmp/spike-conversor/**` (sin commitear), `docs/decisiones/026-herramientas-del-conversor.md` (Propuesta) | tabla de tiempos y memoria por formato | ✅ | 22/12/2026 |
| 2 | Núcleo y ejecución aislada: errores, resultado, orquestación, subproceso con límites y carpeta temporal | `pyproject.toml`, `Dockerfile`, `.dockerignore`, `app/config.py`, `app/core/{errors,result,convert}.py`, `app/infrastructure/job_runner.py`, `app/worker.py`, `tests/unit/**` | Pytest | ✅ | 22/12/2026 |
| 3 | HTTP y almacenamiento: `GET /health`, `POST /convert`, `400/422/503/5xx`, `GET`/`PUT` con host permitido y `Content-Type`, logs | `app/main.py`, `app/api/**`, `app/infrastructure/storage.py`, `tests/unit/**` | Pytest | ✅ | 22/12/2026 |
| 3b | Refactor a POO sin cambiar el comportamiento | `app/core/**`, `app/infrastructure/**`, `app/api/**`, `app/worker.py`, `app/main.py`, `tests/unit/**` | Pytest y contenedor de producción | ✅ | 22/12/2026 |
| 4 | Imagen y PDF (fase 1) | `app/core/pipelines/{image,pdf,thumbnail,__init__}.py`, `pyproject.toml`, `tests/unit/**` | Pytest | ✅ | 22/12/2026 |
| 5 | DXF y DWG (fase 2) | `app/core/pipelines/{dxf,dwg,drawing_sheet,__init__}.py`, `app/infrastructure/tools/dwg2dxf.py`, `pyproject.toml`, `Dockerfile`, `tests/unit/**` | Pytest | ✅ | 22/12/2026 |
| 6 | 3D: STL, OBJ, STEP, IGES, Draco y miniatura (fase 3) | `app/core/pipelines/{cad3d,mesh,render}.py`, `app/infrastructure/tools/gltf_transform.py`, `Dockerfile`, `tests/unit/**`, `pipelines/__init__.py`, `pyproject.toml`, `app/config.py` | Pytest | ✅ | 23/12/2026 |
| 7 | Etapas 3D en procesos separados, regla de 10 MB, compose, variables y Makefile | `infrastructure/docker/docker-compose{,.dev,.prod,.test}.yaml`, `infrastructure/docker/.env.example`, `Makefile`, `app/core/pipelines/{cad3d,mesh,render,__init__}.py`, `app/infrastructure/tools/isolated_reader.py`, `app/model_worker.py`, `app/config.py`, `tests/unit/**` | Pytest; `docker compose config`; contenedor `healthy` con 768 MB | ✅ | 23/12/2026 |
| 8 | Tests de integración (los escribe un agente aparte; se muestran) | `tests/integration/**`, `tests/fixtures/**`, `escenarios.md`, `tests.md`, `backend/test/shared/harness/global-setup.ts`, `backend/src/subsystems/files/infrastructure/files.module.spec.ts` | Pytest y `verificar.mjs --rapido` | ✅ | 23/12/2026 |
| 9 | CI: tests e imagen del conversor | `.github/workflows/ci.yaml` | los mismos comandos en local | ✅ | 23/12/2026 |
| 10 | Punta a punta | — | un archivo por formato contra el backend | ✅ | 23/12/2026 |
| 11 | Documentación descriptiva y registro de inconsistencias | `services/file-converter/README.md`, `docs/arquitectura/{backend,almacenamiento}.md`, `docs/seguimiento/inconsistencias-documentales.md`, `infrastructure/docker/README.md` | relectura contra el código | ✅ | 23/12/2026 |
| 12 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ✅ | 23/12/2026 |
| 12b | Correcciones de la revisión (punto 9) y nueva revisión | `docs/SETUP.md`, `README.md`, `services/file-converter/README.md` | veredicto del revisor-hu | ✅ | 23/12/2026 |
| 13 | Cierre | `.claude/plans/DTC-291/**` | — | ✅ | 23/12/2026 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 22/12/2026 — Rama: «Seguir en esta rama» (`feature/back-preview`; depende del trabajo de DTC-245, que `develop` todavía no tiene).
- 22/12/2026 — Dudas de especificación: «Red propia, y aprobadas las demás respuestas».
  1. 3D sin miniatura: se mantiene «sin vista previa» (DTC-245); el spike tiene que lograr el render, por software si hace falta.
  2. `422` si el parser da error o se cae; `5xx` si se pasa de tiempo o memoria, o falla la herramienta o el almacenamiento.
  3. Pedido mal formado: `400` (el backend lo reintenta).
  4. `Content-Type` de los `PUT`: `image/png` la miniatura; `application/pdf`, `model/gltf-binary`, `image/png` o `image/jpeg` la vista.
  5. Firma el backend (como está hecho). La frase de la task línea 187 se registra en `docs/seguimiento/`; no se tocan la task ni Jira.
  6. Red propia para el conversor, compartida con el backend (y SeaweedFS en desarrollo); se aparta de ADR-017 y de la task, que dicen `torneria-network`. El servicio solo acepta URL del host del almacenamiento. El filtro de salida real queda para DevOps.
  7. Miniatura PNG de hasta 480 px en el lado mayor, sin agrandar. PDF de DWG/DXF: la hoja definida en el dibujo; si no tiene, la menor hoja A donde entre 1:1, o una escala normalizada si supera A0.
  8. En el repo van archivos de prueba chicos y sin datos de clientes; los reales y pesados se usan solo en el spike, sin commitear.
- 22/12/2026 — «Aprobar plan»: los 13 pasos y las descargas del spike (imágenes `python:3.12-slim` y `node:22-slim`, paquetes de Debian, PyPI, `@gltf-transform/cli` y el fuente de LibreDWG), los tests de integración con un agente aparte, `422` si falla `dwg2dxf` y `5xx` si falla `gltf-transform`, y milímetros para un dibujo sin unidades. Sin muestras en `.tmp/spike-conversor/`, se empieza por los pasos 2 a 4 y el spike queda antes del 5.

- 22/12/2026 — «El problema es que enfocaste este servicio a programacion estructurada. La idea sería orientarlo a POO». Aprobado el paso 3b (refactor) antes del 4; los pipelines van con Strategy (ADR-017 dice que cada pipeline «es una función»: se mantienen entrada y salida, cambia la forma).

- 23/12/2026 — «Aprobar paso 6»: incluye subir la memoria por trabajo a 1536 MB y descargar `charset-normalizer`.

- 23/12/2026 — Memoria: «No podemos consumir la mitad de los recursos en una funcionalidad no escencial». «Para archivos 3D de más de 10MB no generamos previsualizacion pero si realizamos la conversion para que se pueda mostrar» y «Voy con 768 MB, aplicá las etapas separadas». Como el backend exige miniatura para dejar el archivo listo, los de más de 10 MB suben una miniatura genérica. Contenedor de 768 MB y unos 650 MB por trabajo (reemplaza los 1536 MB del paso 6 y el 1 GB de ADR-017).

- 23/12/2026 — Reserva de memoria del conversor en producción: 256 MB (confirmada por el desarrollador).

- 23/12/2026 — Duda 5 de `escenarios.md`, al aprobar el cierre: en un 3D de hasta 10 MB, si dibujar la miniatura se pasa de tiempo o memoria, se sigue respondiendo `5xx` y el backend reintenta.

## Pendientes

- La task, DTC-245, el contrato, ADR-010, ADR-017, ADR-026 y Jira quedaron actualizados (23/12/2026). DevOps tiene que confirmar la instancia (DOC-60) y poner el filtro de salida de red (DOC-62).
- Sin probar: un DWG real de AutoCAD 2010 o posterior (el único de las muestras es relleno).
- Sin probar: la imagen en arm64; la instancia planificada es `t4g.small`.

## Bitácora

- 23/12/2026 — Cierre: 47 escenarios ubicados en `tests.md`; 155 unitarios y 70 de integración del conversor en verde (paso 11, sin cambios de código después); verificación completa del backend en verde en el paso 8, sin cambios en `backend/` después. Sin migraciones.
- 23/12/2026 — Origen de `tests/fixtures/drawing.dwg`: lo copió el desarrollador el 22/12/2026, ante el pedido de un DWG chico y sin datos de clientes.
- 23/12/2026 — Paso 12b hecho: segunda vuelta del revisor-hu, «lista para cerrar».
- 23/12/2026 — Paso 12: revisor-hu responde «requiere cambios», punto 9 (`docs/SETUP.md` viejo; la reserva de 256 MB de DOC-60 no está en las decisiones). Detalle y observaciones en `revision.md`.
- 23/12/2026 — Paso 11 hecho: `services/file-converter/README.md` (con los diagramas de arquitectura, procesos, Strategy y memoria que pidió el desarrollador), `docs/arquitectura/{backend,almacenamiento}.md`, `infrastructure/docker/README.md` y DOC-59 a DOC-65. Los seis diagramas renderizan; el comando de tests del README pasa (225).

- 23/12/2026 — Paso 10 hecho (datos cargados por el desarrollador). Contra el backend, solicitud de prueba COT-6: los 12 formatos quedaron `READY` con su vista (PDF, GLB o IMAGE) y miniatura; `grande.obj` (38 MB) con la genérica; `roto.step`, `sldprt` y un DWG falso R2010 en `NO_PREVIEW`; un DXF de 50.000 líneas falló por memoria (`500`), se reintentó y el conversor siguió sano. Desde la máquina, dos pedidos al backend (un confirmar y un GET) y una vez más en la medición quedaron sin respuesta 30 s; desde dentro del contenedor, 216 pedidos sin demoras, incluso durante una conversión pesada: apunta al reenvío de puertos de Docker Desktop (no probado).

- 23/12/2026 — Paso 10 empezado: SeaweedFS y el conversor arriba (`make storage-up`, mismo código que el repo); archivos de prueba armados en la carpeta temporal. Frenado: la base de desarrollo no tiene usuarios ni clientes; falta `make populate`.

- 23/12/2026 — Paso 10 ajustado por el desarrollador: no se repiten los tests ni la verificación del backend («ya pasan todos»); queda la punta a punta.

- 23/12/2026 — A pedido del desarrollador («Sí, formatealos»): `ruff format` sobre 6 archivos de `tests/integration/` (el árbol sintáctico quedó igual) y la CI ahora revisa el formato de `app` y `tests`. Lint, formato y 225 tests en verde.

- 23/12/2026 — Paso 9 hecho: job `file-converter` en la CI (solo PR, por ADR-010): tests en la imagen, lint, formato de `app` y `tests/unit`, e imagen de producción, con las capas cacheadas; `docker-build` incluye el servicio. En local pasan los mismos comandos (225 tests). El workflow no corrió en GitHub.

- 23/12/2026 — Paso 8 hecho: `files.module.spec.ts` borra `FILE_CONVERTER_URL` (aprobado por el desarrollador). Verificación completa del backend en verde: 1666 unitarios y 737 de integración. En la corrida anterior, un hook de `identity-persistence.int.spec.ts` superó los 30 s una vez y no se repitió.

- 23/12/2026 — Paso 8, casi hecho: escenarios 45 a 47 (Dec. 10), tests de la regla de 10 MB (10 casos) y `global-setup.ts` sin conversor (lo escribió `autor-tests`: el hook G10 no se lo permite a otro). Conversor: lint y 225 tests en verde. **La verificación completa del backend falla**: 1665 de 1666 unitarios; `files.module.spec.ts` espera no tener conversor y hereda `FILE_CONVERTER_URL` del compose. La integración del backend no llegó a correr. Propuesta sin aprobar: borrar la variable en el `beforeEach` de ese spec, como ya hace con `STORAGE_DRIVER`.

- 23/12/2026 — Paso 7 hecho: la lectura 3D corre en su propio proceso (`app/model_worker.py`, `IsolatedReader`); los modelos de más de 10 MB llevan `GenericThumbnail`; 650 MB por trabajo. En un contenedor de 768 MB y 1 CPU convirtieron 8 de 11 casos sin caídas; quedan sin vista previa el STEP de 52 MB, el IGES de 50 MB y el DXF de 50.000 líneas (pico del contenedor 745 MB). Lint, formato, 155 unitarios y 60 de integración en verde. Compose: conversor en `converter-network`, solo lectura, sin puertos, `cap_drop`; dev lo arranca con `dev-up` y `storage-up`, prod con límite de 768 MB y el backend espera a que esté sano, test lo deja en el perfil `previews`. Levantado `healthy` en un proyecto aparte. Sin probar contra el backend (paso 10).

- 23/12/2026 — Paso 6 hecho: `ModelPipeline` con `CadReader` (cascadio) y `MeshReader` (trimesh), `GltfTransform` y `ModelRenderer` (VTK en un proceso aparte: si se cae, queda el GLB sin miniatura). Los STL y OBJ también salen con Draco: la tabla de formatos de la task dice «GLB» y la de fases «GLB con Draco». Lint, formato, 147 unitarios y los 60 de integración en verde. Muestras reales y archivos de 20 a 52 MB convirtieron con 1 CPU en menos de 25 s con un límite de 1536 MB. Producción en solo lectura convirtió STEP, IGES y STL; la imagen pesa 2,02 GB (dato que falta en el ADR-026). Para el paso 7: con 1536 MB por trabajo, el límite de 1 GB de ADR-017 no alcanza.

- 22/12/2026 — Paso 5 hecho: `DxfPipeline`, `DrawingPlotter`, `SheetSelector`, `DwgPipeline` y `Dwg2Dxf`; ezdxf 1.4.5, matplotlib 3.11.2 y LibreDWG 0.15 compilado en el Dockerfile. El área del plano se mide sobre lo que se traza (la caja de un texto multilínea la inflaba y bajaba la escala) y los DXF binarios se leen aparte. A pedido del desarrollador («Hay que buscar la manera de que la reconstruccion de la imagen no sea tan lenta»): LibreDWG sin escritura ni JSON y con `-O1` (compilar pasa de 217 s a 39 s, mismo DXF) y caché de pip; construcción completa 1 min 28 s, tras un cambio de código 2 s. Lint, formato y 128 unitarios en verde; integración de planos y errores 45 en verde. Producción (516 MB, solo lectura) convirtió DXF y DWG. Pendiente: actualizar en el ADR-026 el tiempo de compilación y el tamaño de `dwg2dxf`; caché de la imagen en CI (paso 9).

- 22/12/2026 — Paso 1 (spike) hecho: `docs/decisiones/026-herramientas-del-conversor.md` en estado Propuesta. Herramientas: ezdxf y matplotlib, LibreDWG 0.15, cascadio (sin cadquery-ocp), trimesh, `gltf-transform` y VTK con EGL. Tolerancia del mallado según el tamaño. Propone 1536 MB por trabajo y 2 GB por contenedor (decide DevOps). Sin verificar: DWG reales de 2010 en adelante (`Architectural Blueprint.dwg` no es un DWG real) y tiempos en la EC2. El paso 5 suma `pyproject.toml` y `pipelines/__init__.py`; el 6 necesita `charset-normalizer` (descarga a avisar) y Node en la imagen. Pendiente de aprobación: 5.

- 22/12/2026 — Paso 4 hecho: `Thumbnailer`, `ImagePipeline`, `PdfPipeline` y `PdfRasterizer` (lo reutiliza el paso 5); Pillow 13.0.0 y pypdfium2 5.16.0. La miniatura de un PDF se dibuja con 480 px en el lado mayor aunque la página sea más chica (es vectorial); las fotos se enderezan por EXIF. Lint, formato y 93 unitarios en verde; integración de imagen, PDF, errores y servicio: 51 en verde y 1 en rojo esperado (reconvertir un STL, paso 6). Contenedor de producción en solo lectura convirtió PDF, JPG y PNG.

- 22/12/2026 — Paso 3b hecho: el conversor reorganizado en clases (`JobFolder`, puertos `Storage` y `JobRunner` como clases abstractas, `Pipeline` y `PipelineRegistry`, `JobWorker` y `FailureClassifier`, `JobLimits`, `ExitStatus` y `JobProcess`, `AllowedHosts`, `ErrorResponder`, `ConvertController`, `ConverterApplication`, familias `DefinitiveFailure` e `InfrastructureFailure`). `routes.py` pasó a `controller.py`. Único cambio observable: un pedido con URL no permitida ahora deja su línea de log. Lint, formato y 65 unitarios en verde; contenedor de producción probado. El paso 4 suma a su lista `pipelines/__init__.py` y `pyproject.toml`.

- 22/12/2026 — Paso 3 hecho: `app/main.py`, `app/api/{schemas,errors,routes}.py`, `app/infrastructure/storage.py` (solo el host del almacenamiento, sin redirecciones ni proxy, `PUT` con `Content-Length`, sin URL en errores ni logs, original de más de 50 MB `422`). `printableUploadUrl` es opcional. Lint, formato y 64 unitarios en verde; la imagen de producción levanta y responde `/health`, `422` y `400` sin root. El paso 4 suma a su lista `app/core/pipelines/__init__.py` y `pyproject.toml` (si lo aprueba).

- 22/12/2026 — El autor de tests entregó `tests/integration/` (21 funciones, 60 casos; sin correr, se revisan en el paso 8). A tener en cuenta: el `PUT` tiene que mandar `Content-Length` (paso 3); una imagen de otro formato que su extensión da `422` (paso 4); la vista isométrica no la verifica ningún test (sumar un unitario en el paso 6); el caso DWG se saltea hasta que exista `tests/fixtures/drawing.dwg`, chico y sin datos de clientes; `printableUploadUrl` no se valida.

- 22/12/2026 — Paso 2 hecho (el 1 espera las muestras): `services/file-converter/` con `pyproject.toml` (versiones fijadas), `Dockerfile`, configuración, errores, resultado, `ConvertFile` (un trabajo a la vez, carpeta temporal, log sin URL), `SubprocessJobRunner` y `worker.py`; registro de pipelines vacío. El límite de memoria se controla mirando la memoria residente del trabajo y sus hijos (a confirmar en el spike, junto con un `std::bad_alloc` de C++, que hoy se leería como archivo dañado). Lint, formato y 29 unitarios en verde en la imagen de test. Autor de tests de integración lanzado en segundo plano (no lee `app/`).

- 22/12/2026 — Arranque. Fuente resuelta por nombre (no tiene número de HU). Contrato vigente: Sprint 4. Backend arriba y migraciones al día.
- 22/12/2026 — Cotejo con Jira: ok (título, sprint 4, alcance, contrato y los 15 escenarios coinciden).
- 22/12/2026 — `escenarios.md` escrito por el analista-spec (36 escenarios, 10 dudas). Se presentaron al desarrollador con respuesta propuesta para las dudas 1-6 y 9, más dos puntos propios: los archivos de prueba versionados sin datos de clientes y las muestras del spike en `.tmp/spike-conversor/`. Las dudas 7 y 8 quedan cubiertas por el `422` y la 10 por el spike.
