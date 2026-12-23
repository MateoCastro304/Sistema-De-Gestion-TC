# Plan de tests — DTC-291 Servicio conversor de archivos

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

Rutas: `tests/…` es `services/file-converter/tests/…` (pytest, dentro de la imagen de test). Las citas del backend
son de `backend/`.

## Escenario → test

| # | Nivel | Archivo › caso | Estado |
| --- | --- | --- | --- |
| 1 | I | `tests/integration/test_convert_pdf.py` › miniatura de la primera página y copia del PDF | ✅ |
| 2 | I | `tests/integration/test_convert_2d.py` › `dxf` y `dwg` | ✅ |
| 3 | I | `tests/integration/test_convert_3d.py` › `step`, `stp`, `iges`, `igs` de hasta 10 MB, con Draco | ✅ |
| 4 | I | `tests/integration/test_convert_3d.py` › `stl`, `obj` de hasta 10 MB | ✅ |
| 5 | I | `tests/integration/test_convert_image.py` › `jpg`, `jpeg`, `png` | ✅ |
| 6 | U | `tests/unit/test_models.py` › un modelo que no se puede dibujar queda sin miniatura | ✅ |
| 7 | I | `tests/integration/test_convert_errors.py` › dañado o de otro formato: `422` sin ningún `PUT` | ✅ |
| 8 | I | `tests/integration/test_convert_errors.py` › `sldprt`, `xlsx`, extensión desconocida: `422` | ✅ |
| 9 | I | `tests/integration/test_service.py` › `503` con un trabajo en curso | ✅ |
| 10 | U | `tests/unit/test_job_runner.py` › caída, tiempo, memoria y el trabajo siguiente | ✅ |
| 11 | I | `tests/integration/test_service.py` › convertir dos veces escribe en las mismas URL | ✅ |
| 12 | I | `tests/integration/test_service.py` › `GET /health` | ✅ |
| 13 | — | sin test: se revisa en el contenedor levantado (`docker compose config`, `docker inspect`; hecho el 23/12/2026) | ✅ |
| 14 | — | sin test automático: punta a punta a mano contra el entorno de desarrollo (hecha el 23/12/2026) | ✅ |
| 15 | → | los casos de 1 a 5, 7 y 8, con un archivo real por formato, corren en el job de CI | — |
| 16 | U | `tests/unit/test_storage.py` › un original de más de 52.428.800 bytes da `422` (el tiempo y la memoria con 50 MB se miden en el spike) | ✅ |
| 17 | → | `test/modules/files/download-file.int.spec.ts` › `descarga concedida` › entrega el original con su nombre… | — |
| 18 | → | `process-pending-previews.use-case.spec.ts` › una falla definitiva deja el archivo sin vista previa… | — |
| 19 | → | `process-pending-previews.use-case.spec.ts` › no reintenta antes de la espera y sí al cumplirse; `secuencia …` | — |
| 20 | → | `test/modules/files/process-previews.int.spec.ts` › `cola` › no vuelve a procesar un archivo ya resuelto | — |
| 21 | → | `test/modules/files/get-file.int.spec.ts` › `errores comunes de los cuatro GET` › un pedido sin sesión | — |
| 22 | → | `test/modules/files/get-file.int.spec.ts` › `acceso por rol` | — |
| 23 | → | `test/modules/files/get-file.int.spec.ts` › `errores comunes…` › un fileId que no es UUID | — |
| 24 | → | `test/modules/files/get-file.int.spec.ts` › `errores comunes…` › un fileId inexistente | — |
| 25 | → | `test/modules/files/get-file-preview.int.spec.ts` › responde 409 PREVIEW_NOT_READY… | — |
| 26 | → | `get-file-preview.use-case.spec.ts` › un .%s sin vista previa responde PREVIEW_NOT_AVAILABLE | — |
| 27 | → | caso 1: `printable: false` y ningún `PUT` a `printableUploadUrl` | — |
| 28 | → | caso 10: la carpeta temporal se borra con éxito y con error | — |
| 29 | U | `tests/unit/test_convert.py` › el log lleva `fileId`, extensión, resultado y tiempo, y ninguna URL firmada | ✅ |
| 30 | U | `tests/unit/test_config.py` › tiempo por trabajo menor que 120 s | ✅ |
| 31 | — | sin test: `docker compose config` en el paso de Compose (hecho el 23/12/2026) | ✅ |
| 32 | — | sin test: `docker compose config` con el archivo de producción (hecho el 23/12/2026; reserva de 256 MB) | ✅ |
| 33 | — | sin test: `docker compose config` en el paso de Compose y punta a punta (hecho el 23/12/2026) | ✅ |
| 34 | → | `s3-file-storage.adapter.spec.ts` › firma la %s para el conversor con la dirección interna | — |
| 35 | — | sin test: el monitoreo es de DevOps y queda fuera de este plan | — |
| 36 | — | sin test: se ve al correr la CI en el pull request | 👀 |
| 37 | I | `tests/integration/test_convert_errors.py` › falta un campo o tipo inválido: `400` | ✅ |
| 38 | I | `tests/integration/test_convert_errors.py` › URL de otro host: `400` | ✅ |
| 39 | I | `tests/integration/test_convert_errors.py` › falla el `GET` o un `PUT`: `5xx` | ✅ |
| 40 | I | casos de 1 a 5: cada `PUT` con su `Content-Type` | ✅ |
| 41 | U | `tests/unit/test_thumbnail.py` › hasta 480 px, sin agrandar | ✅ |
| 42 | U | `tests/unit/test_drawing_sheet.py` › usa la hoja definida | ✅ |
| 43 | U | `tests/unit/test_drawing_sheet.py` › menor hoja A a escala 1:1; sin unidades, milímetros | ✅ |
| 44 | U | `tests/unit/test_drawing_sheet.py` › escala normalizada si supera A0 | ✅ |
| 45 | I | `tests/integration/test_convert_3d.py` › más de 10 MB: GLB propio y miniatura genérica | ✅ |
| 46 | I | `tests/integration/test_convert_3d.py` › 10.485.760 bytes exactos: miniatura del modelo | ✅ |
| 47 | → | caso 10 (`tests/unit/test_job_runner.py`, memoria: `5xx` y el servicio sigue) y caso 19 (reintentos del backend); con los archivos reales se midió a mano en un contenedor de 768 MB | — |

Niveles: **U** unitario · **I** integración (la app HTTP con las herramientas reales y un almacenamiento falso) ·
**—** sin test automático, con motivo · **→** ya cubierto, con la cita.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

## Quién escribe los tests de integración

El `autor-tests` solo puede escribir en `backend/test/`. Los escribe un agente general aparte, lanzado al aprobar el
plan (antes de que exista `app/`), con la indicación de no leerla. Escribe en `tests/integration/` y
`tests/fixtures/`.

## Overrides para el autor de tests

- `app/main.py` › `create_app(settings)`: arma la app.
- `app/config.py` › `Settings(allowed_hosts, job_timeout_seconds, job_memory_mb)`: el host permitido apunta al
  almacenamiento falso (un servidor HTTP local del propio test).

## Conteo

| | Previsto (escenarios) | Real |
| --- | --- | --- |
| Unitarias | 9 | 9 escenarios (155 casos) |
| Integración | 14 | 16 escenarios (70 casos) |

## Revisión manual

- 13, 31, 32, 33: configuración de Compose y del contenedor (hecha).
- 14: punta a punta con el backend y SeaweedFS (hecha).
- 36: job de CI en el pull request (pendiente: la CI no corrió todavía).
