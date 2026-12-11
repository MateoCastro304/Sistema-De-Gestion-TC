# Revisión del front — DTC-245 Archivos y previsualizaciones (task técnica de CU-13 y CU-14.1)

Escrito por: revisor-front · 2026-12-09 (segunda pasada)

Primera pasada: `frontend/src/features/files/**`, `quotations/components/{ItemDrawing,RequestDocuments}.tsx`,
`quotations/utils/documents.ts`, `quotations/api/quotations.db.ts`, `quotations/README.md`,
`requests/api/requests.{db,mocks}.ts`, `app/mocks/handlers.ts`, `shared/components/ui/Modal.tsx`,
`styles/styles.css`, `e2e/files/previews/previews.e2e.spec.ts`, `vite.config.ts`, `playwright.config.ts`,
`eslint.config.js`, `package.json`, `package-lock.json`, `docs/arquitectura/frontend-{estructura,mocks,shared}.md`,
`docs/testing/pruebas-frontend.md`. El harness (`.claude/hooks/**`, `scripts/init.mjs`, paso 1) solo se miró para
el alcance.

Segunda pasada (solo las correcciones): `files/components/FileIcon.tsx` (antes `icons.tsx`),
`files/utils/threeScene.ts` (antes `three-scene.ts`) y sus imports (`index.ts`, `FileViewerModal.tsx`,
`DownloadOriginalButton.tsx`, `PdfViewer.tsx`, `ZoomControls.tsx`, `ModelViewer.tsx`), `files/README.md`,
`ModelViewer.tsx` (caída a la captura), `files/utils/errorMessages.ts` (eliminado), `pdfjs.ts`/`threeScene.ts`
(comentarios), `files.db.ts:132-134`, `previews.e2e.spec.ts:150-165`, `docs/arquitectura/frontend.md`
(`git diff HEAD`).

Fuentes: task `task-archivos-y-previsualizaciones.md`; contrato vigente `API_CONTRACT_SPRINT_3.md` §3.15
(5299-5672) y §8.1; prototipo vigente `Castro Torneria - Prototipo (un solo archivo) 3.2.html` (`visorPlano`,
`itPlano`, "Ver en grande", "Descargar original", "Restablecer vista", pie de la vista, `cancelLabel: 'Cerrar'`,
ancho 1100 px); `escenarios.md`, `tests-front.md`, `progreso-front.md`.

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Estructura: `index.ts` entre features, `app/providers`, imports `@/`, nombres, ruta/menú/panel | ✅ | Entradas entre features por `index.ts` (`ItemDrawing.tsx:2-3`, `RequestDocuments.tsx:2-3`, `documents.ts:35`, `files/types/file.ts:1`); de `app/` solo `app/providers/ToastContext`; los `*.db.ts`/`*.mocks.ts` importan solo `api/*.db.ts` y `types/` de otra feature (`frontend-estructura.md:191`). Sin ruta, menú ni panel nuevos (no hay pantalla propia). **Corregido:** los nombres siguen `frontend-estructura.md:241,251`: `components/FileIcon.tsx` (`index.ts:9`, `FileViewerModal.tsx:10`, `DownloadOriginalButton.tsx:6`, `PdfViewer.tsx:8`, `ZoomControls.tsx:2`) y `utils/threeScene.ts` (`ModelViewer.tsx:8,68`); no quedan referencias a `icons`/`three-scene` en `frontend/` ni en `docs/`; `files/README.md:21,54,57` al día |
| 2 | `rules/frontend.md`: `shared/`, `http`, `ApiError`, `canAccess()`/`MODULE_ROLES`, estilos, accesibilidad, castellano | ✅ | `http` en `files.api.ts:1`; `Button` y `Modal` de `@/shared/components/ui`; `authorize(request, MODULE_ROLES.quotationRequests)` (`files.mocks.ts:36`); estilos en `styles.css` (en línea solo custom properties); `aria-label` en botones de solo ícono, `role="img"` en canvas, `role="status"` en "Procesando…"; castellano. Errores: sin `errorMessages.ts`, la pantalla muestra textos fijos ya aprobados ("No se pudo abrir la vista del archivo.", `FileViewerModal.tsx:83`, `PdfViewer.tsx:96`, `ModelViewer.tsx:87`; "No se pudo descargar el archivo.", `DownloadOriginalButton.tsx:25`; "No se pudo imprimir el archivo.", `FileViewerModal.tsx:53`), sin mostrar el `message` del backend; la única decisión por error se toma por `code` con `isApiError` (`ModelViewer.tsx:50`). Anotado en `files/README.md:59` |
| 3 | Contrato: endpoints, campos, parámetros, errores tratados, nada fuera del alcance (§8) | ✅ | Los 4 `GET` de §3.15 con sus formas; `/preview` al abrir y sin caché (D-84); consulta periódica solo en `PROCESSING`; visor por `previewFormat`; three.js y pdf.js por `import()`; liberación al cerrar; `/download` en cada clic. **Corregido:** 3D con `hasPrintable` y `404 PRINTABLE_NOT_AVAILABLE` imprime la captura de la vista actual (`ModelViewer.tsx:39,46-54`; contrato 5637-5639); otro error sigue al aviso de "No se pudo imprimir". La captura se toma antes de pausar y el dibujo se reanuda en `finally` |
| 4 | Mocks: responden como el contrato, helpers de `shared/mocks/`, `authorize`, registrados, no exportados | ✅ | Sin cambios de forma respecto de la primera pasada. `files.db.ts:132-134`: el `blob:` de la descarga simulada se revoca al vencer (`DOWNLOAD_SECONDS`), como la URL firmada de S3 |
| 5 | Prototipo: títulos, rótulos, botones, mensajes y avisos (salvo §8 o decisión registrada) | ✅ | Sin cambios de textos en esta pasada. Título = nombre del archivo, 1100 px, pie con "Cerrar"; notas del pie como el prototipo; "Ver en grande", "Descargar original", "Imprimir", "Restablecer vista", "Arrastrá para girar · rueda para acercar". Lo que no está en el prototipo, aprobado en `progreso-front.md:58,62,65` y en la bitácora del paso 8 |
| 6 | Escenarios y tests: cada escenario en `tests-front.md`, ninguno borrado ni reescrito, `rules/frontend-tests.md`, ningún test debilitado | ✅ | Los 78 escenarios en `tests-front.md:14-50`; `describe` con `[DTC-245][CU-13][CU-14.1]` y `@sprint3`; selectores por rol y texto; sin importar `src/`. **Corregido:** `previews.e2e.spec.ts:154-155` ahora comprueba que ningún botón cuyo nombre contenga "Pedido LS-2290.pdf" (salvo "Descargar original") exista; antes buscaba "Ver en grande", que nunca existe en esa vista. La aserción es más estricta, no más débil, y prueba lo que pide el esc. 16. `tests-front.md` (estados y conteo) se pone al día en el cierre, paso 15 |
| 7 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | **Corregido:** `docs/arquitectura/frontend.md:107` dice que el paquete está casi sin dividir y que solo los visores (pdf.js, three.js y el decodificador de Draco, de `features/files`) van aparte y se bajan al abrir un visor; esto cubre también lo de Draco de `progreso-front.md:59`. Sin bitácora. Aprobado por el desarrollador según el mensaje del principal. `git diff HEAD -- docs/` solo toca descriptiva; normativa sin cambios |
| 8 | Alcance: nada fuera de la HU ni del backend; sin dependencias ni configuración nuevas sin decisión | ✅ | Sin cambios en `backend/` ni archivos nuevos fuera de los ya revisados (`git status --short`). Dependencias y configuración con decisión registrada (`progreso-front.md:55,65,67,83,94-95`), sin cambios en esta pasada |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

**Veredicto:** lista para cerrar.

## Lo bloqueante

Nada. Los dos ❌ de la primera pasada (puntos 1 y 7) están corregidos.

## Menores

De los seis de la primera pasada:

1. `errorMessages.ts` mostraba el `message` de la API: resuelto (eliminado; textos fijos aprobados, ver punto 2).
2. Comentarios "Bibliotecas del visor": resuelto (`pdfjs.ts:3`, `threeScene.ts:7` citan "4. Frontend").
3. `PRINTABLE_NOT_AVAILABLE` con `hasPrintable: true`: resuelto (`ModelViewer.tsx:46-54`). No tiene E2E (los
   datos de los mocks son coherentes); es una rama de una línea.
4. Aserción de `previews.e2e.spec.ts:154`: resuelto.
5. `tests-front.md` con los E2E en 🔴 y el conteo previsto: **sigue pendiente**, se pone al día en el paso 15
   (cierre).
6. `blob:` sin revocar en `files.db.ts`: resuelto.

## Preguntas para el desarrollador

1. **Archivo sin vista previa:** la task (§4) y el contrato (5422) piden "el ícono del tipo de archivo". En
   "Plano del ítem", `FileThumbnail.tsx:29` muestra la extensión en texto ("PDF"), y en la documentación de la
   solicitud se ve el ícono de `documentIcon`. ¿La extensión en texto vale como "ícono del tipo"? Ya figura en
   la revisión manual de `tests-front.md:98`.
2. **Qué camino de impresión de PDF cubren los E2E:** la bitácora del paso 9 dice que los E2E prueban el camino
   de pdf.js porque el headless shell no tiene visor de PDF. Con `channel: 'chromium'`, `pruebas-frontend.md`
   dice que ahora sí lo tiene (`navigator.pdfViewerEnabled`). Si es así, el test del escenario 26 pasa por el
   iframe con `blob:` y el camino alternativo (`printPdfAsImages`, `print.ts:142-157`) queda sin E2E. ¿Se acepta
   así o se agrega a la revisión manual?
3. **Draco:** sigue pendiente la propuesta de quitar `public/draco/` y su `globalIgnores`
   (`progreso-front.md:74`). Si se quita, hay que cambiar `DRACO_PATH` (`threeScene.ts`), `files/README.md:26`,
   el comentario de `eslint.config.js:28` y la mención del decodificador de Draco en
   `docs/arquitectura/frontend.md:107`.

## Estado de la verificación (informado por el principal, no corrido por el revisor)

- Segunda pasada: `node scripts/verificar.mjs --front --rapido --e2e e2e/files`: verde (lint, build, 12/12).
- Primera pasada: `--e2e e2e/quotations` 94/94; `node scripts/verificar.mjs --front` (completa) 207/208. Falla
  solo "condición de pago y motivo admiten 200 caracteres…"
  (`e2e/quotations/commercial-conditions/commercial-conditions.e2e.spec.ts:484`, DTC-229, ajeno a esta task) por
  el límite de 30 s con la suite en paralelo; corrido solo, pasa.
- **Pendiente:** el desarrollador decidió arreglar ese test más adelante. La revisión no bloquea, pero el cierre
  necesita la marca de la verificación completa en verde.
