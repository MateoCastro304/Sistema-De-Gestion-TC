# Revisión — DTC-291 Servicio conversor de archivos (tarea técnica)

Escrito por: revisor-hu · 23/12/2026 · segunda vuelta
Archivos revisados: los 76 de `git diff --stat 97baf07` en la primera vuelta. En la segunda, los cambios sin
commitear: `docs/SETUP.md`, `README.md`, `services/file-converter/README.md` y `progreso.md`. El código, los tests y
Compose no cambiaron entre las dos, así que los puntos 1 a 8 se mantienen. De `tests/fixtures/drawing.dwg` (binario)
no se pudo ver el contenido.

Alcance: lectura del código. El revisor no corrió los tests, el lint, la construcción de la imagen ni Compose; los
225 tests en verde son el dato de `progreso.md` (el conteo de casos, contado sobre los archivos, coincide).

Las reglas de `rules/backend.md` y `rules/backend-tests.md` valen para `backend/`. En el servicio Python se
revisaron contra la task, ADR-017 y las decisiones del desarrollador.

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Fronteras y propiedad del dato (ADR-014) | ✅ | `fronteras.mjs --archivos …/files.module.spec.ts`: sin violaciones. El conversor no accede a la base: solo usa las URL del pedido (`app/infrastructure/storage.py`) |
| 2 | `rules/backend.md` (agregado, transiciones, `create`/`reconstruct`, errores, DTO, controller) | ➖ | En `backend/` solo cambiaron `files.module.spec.ts` y `global-setup.ts`, que son de prueba |
| 3 | Contrato: status, forma, orden de los chequeos, rechazo sin escritura | ✅ | `POST /convert` coincide con la task (31-52) y con `HttpPreviewGeneratorAdapter`: respuesta (`app/api/schemas.py:35-42`), `400/422/500/502/503` (`app/api/errors.py:23-29`), `400` en vez del `422` de FastAPI (`errors.py:43-46`). Host, extensión y "ocupado" se controlan antes de descargar, y se sube recién con todo generado (`app/core/convert.py:61-84`) |
| 4 | Máquina de estados | ➖ | El servicio no guarda estado; `PROCESSING` → `READY`/`NO_PREVIEW` es de DTC-245 y no cambió |
| 5 | Tests: falsos positivos, redundancia, límites | ✅ | Cuerpo de éxito exacto, `422` con sus claves exactas y sin ningún `PUT`, `400` sin tocar el almacenamiento (`test_convert_errors.py:9-21`). Sin etiquetas de CU. Conteo real: **155 U / 70 I**, igual que `tests.md`. Ver observación 5 |
| 6 | Cada escenario de `escenarios.md` está en `tests.md`, ninguno borrado ni reescrito | ✅ | Los 47 están, con test, cita o motivo. Se comprobó que existen las citas de 17 a 26 y 34. Los 13, 31, 32, 33 y 36 son de revisión manual (👀); el 36 no corrió todavía en GitHub |
| 7 | Ningún desvío nuevo ni entrada nueva en la línea base | ✅ | `.claude/hooks/` y la tabla "Desvíos conocidos" sin cambios |
| 8 | Esquema | ➖ | `backend/prisma/` sin cambios |
| 9 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | `docs/SETUP.md:165, 176, 581` ya nombran al conversor, como `Makefile:169-170`. La reserva de 256 MB que cita DOC-60 está registrada como decisión del desarrollador en `progreso.md`. ADR-026 es nuevo y estaba en el plan (paso 1); en la task solo cambiaron el id de Jira y el formato |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

## Resuelto desde la primera vuelta

- Punto 9: `docs/SETUP.md` actualizado y reserva de memoria confirmada y registrada.
- Observaciones: el README del servicio aclara que `/tmp` ocupa memoria del contenedor, el README de la raíz nombra al
  conversor, y `progreso.md` ya no tiene el pendiente vencido.

## Observaciones (no son ❌)

1. **Decisión abierta (duda 5 de `escenarios.md`).** En un 3D de hasta 10 MB, si dibujar la miniatura se pasa de tiempo
   o memoria, se responde `5xx` y se pierde el GLB. El código sigue la Dec. 2; la Dec. 1 y el escenario 6 de la task
   admiten `200` con `thumbnail: false`. Está en los pendientes: lo decide el desarrollador.
2. **ARM sin probar.** La instancia planificada es una `t4g.small` arm64 (`auditoria-devops.md:225`) y la imagen nunca
   se construyó en esa arquitectura. Está en los pendientes; conviene probarlo antes de desplegar.
3. **Origen del DWG versionado.** No está registrado de dónde salió `tests/fixtures/drawing.dwg` (Dec. 8: sin datos de
   clientes). Está en los pendientes, pero el archivo ya está commiteado (`2e8758e`): conviene confirmarlo antes de
   subir la rama o abrir el pull request.
4. **`core` importa `infrastructure`.** `app/core/pipelines/__init__.py:12-14` arma las herramientas concretas,
   mientras que `app/main.py:23` se declara «el único lugar que elige las implementaciones» y el diagrama del README
   muestra que `core` llega a `infrastructure` solo por puertos. ADR-013 rige el backend, no este servicio.
5. **Tests repetidos entre niveles.** `tests/unit/test_pipelines.py:32-65` prueba con las herramientas reales casi lo
   mismo que `test_convert_image.py`, `test_convert_pdf.py` y los casos de archivo dañado de integración.
6. **Miniatura de un PDF de página chica.** Se dibuja a 480 px aunque la página sea menor (`pdf.py:19-27`); la Dec. 7 y
   la fila 41 dicen «sin agrandar». El motivo (es vectorial) está solo en la bitácora.

**Veredicto:** lista para cerrar
