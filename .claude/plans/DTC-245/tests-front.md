# Plan de tests del front — DTC-245 Archivos y previsualizaciones

Escrito por: principal. Ubica cada escenario de `escenarios.md` (78, del analista-spec) en un nivel y un archivo.
**No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita.

La task tiene dos lados: subir (HU-13, rama `feature/DTC-2-register-quotation-request-frontend`, sin mergear) y
ver. Este plan cubre **ver**. Los escenarios de la subida y las reglas que solo valida el backend van con `—`.

## Escenario → test

Archivo de los E2E: `e2e/files/previews/previews.e2e.spec.ts` (abreviado `previews`), describe
`[DTC-245][CU-13][CU-14.1] Archivos y previsualizaciones`.

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | `previews` › un archivo que se está procesando muestra el indicador, no abre la ventana y al quedar listo se puede ver (esc. 1 y 19) | ✅ |
| 2-3 | — | validación de formato y tamaño del formulario de HU-13 (rama DTC-2); el 400 lo da el backend | — |
| 4-5 | — | solo backend: `FILE_SIZE_MISMATCH`, `FILE_NOT_UPLOADED` al confirmar (HU-13) | — |
| 6 | — | cancelar el alta es del formulario de HU-13 | — |
| 7 | — | solo backend: limpieza a las 24 h | — |
| 8 | — | reintentar desde el detalle de la solicitud: la pantalla no existe todavía (HU-13) | — |
| 9-10 | → | ya cubierto por `e2e/quotations/items/items.e2e.spec.ts` (HU-14.1, escenario 59: archivo de otra pieza) | — |
| 11 | E2E | `previews` › un PDF listo abre la ventana con su vista y el pie "Vista del PDF original." | ✅ |
| 12 | E2E | `previews` › un DWG listo abre la vista del PDF generado, con su pie, y se cambia de hoja | ✅ |
| 13 | E2E | `previews` › un STEP listo abre el visor 3D con su pie, la ayuda para girar y "Restablecer vista" (con el 20) | ✅ |
| 14 | → | mismo visor que el 13; el GLB sin Draco lo carga `brida-p450.step` en el test del 24 | — |
| 15 | E2E | `previews` › una foto lista abre el visor de imagen y se puede acercar | ✅ |
| 16 | E2E | `previews` › un archivo sin vista previa no abre la ventana y solo ofrece "Descargar original" (con el 17 y el 18) | ✅ |
| 17-18 | → | en el test del 16 | — |
| 19 | → | en el test del 1 | — |
| 20 | → | en el test del 13: pide `/preview` recién al abrir y three y pdf.js no se piden antes. Liberar recursos al cerrar → revisión manual | — |
| 21 | E2E | `previews` › "Descargar original" de un DWG listo baja el DWG con su nombre, no el PDF de la vista | ✅ |
| 22-23 | — | solo backend: auditoría de descargas | — |
| 24 | E2E | `previews` › "Imprimir" de un 3D con PDF imprimible pide /printable y lo imprime | ✅ |
| 25 | E2E | `previews` › "Imprimir" de un 3D sin PDF imprimible imprime la vista del visor y no pide /printable | ✅ |
| 26 | E2E | `previews` › "Imprimir" de un plano 2D carga el PDF de la vista en un iframe oculto y no pide /printable. La escala → revisión manual | ✅ |
| 27-30 | — | los roles sin `ERP` ni `EC` no llegan a ninguna pantalla con archivos; el 404 es del backend | — |
| 31 | E2E | `previews` › abrir dos veces el mismo archivo pide la vista dos veces: no reutiliza la URL firmada | ✅ |
| 32 | — | solo backend: cada respuesta trae `thumbnailUrl` nueva (el mock lo imita, la pantalla no lo distingue) | — |
| 33-35 | — | forma del recurso: la cubren los tipos del front y los mocks; sin comportamiento visible propio | — |
| 36-46 | — | validaciones de `POST …/documents` (HU-13 y backend) | — |
| 47-63 | — | `POST …/documents` y `…/confirm` (HU-13 y backend) | — |
| 64-67 | — | parámetros mal formados, inexistentes y sin sesión: la pantalla solo usa ids que vienen de la API | — |
| 68 | — | el ERP todavía no tiene una pantalla con archivos: el borrador le da "Acceso denegado" (ya cubierto en `quotations.e2e.spec.ts`) y el detalle de la solicitud es de HU-13 | — |
| 69 | E2E | `previews` › en la carga de un ítem, "Plano del ítem" muestra los archivos con "Ver en grande" y abre la ventana | ✅ |
| 70 | — | solo backend: descarga en `PROCESSING` | — |
| 71 | — | solo backend: la pantalla solo pide `/printable` si `hasPrintable` | — |
| 72 | — | solo backend: vencimiento y `Range` | — |
| 73-77 | — | archivo y pieza, versiones nuevas: backend (y HU-14.1) | — |
| 78 | — | integridad del original (hash): backend y S3 | — |

Niveles: **E2E** Playwright contra los mocks (lo escribe el autor-e2e) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · 🔴 en rojo (antes de la pantalla) · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-e2e

- Archivo destino: `frontend/e2e/files/previews/previews.e2e.spec.ts`
- Etiqueta: `@sprint3` · Jira: `DTC-245` · CU: `CU-13`, `CU-14.1`
- Mocks de la feature: `features/files/api/files.{db,mocks}.ts`, `features/requests/api/requests.db.ts`, `features/quotations/api/quotations.{db,mocks}.ts`
- Usuarios de prueba por rol: EC → `fpaz`; ERP → `mrios`
- Ruta nueva: ninguna (la carga del ítem y el resumen de la solicitud en la cotización)

## Faltan en los mocks

Nada bloqueante (autor-e2e, paso 6):

- La semilla no tiene un `REQUEST_PDF` listo en un borrador: el escenario 11 usa el plano "P-450 rev B Brida ciega.pdf" (el pie sale de la extensión).
- El 3D con imprimible está en COT-120-2 y el 3D sin imprimible, en COT-121-1: si cambia esa distribución, revisar los tests de imprimir.

## Supuestos de pantalla del autor-e2e

Ninguno está en el contrato ni en el prototipo: la pantalla los cumple, o se re-delega con la cita.

1. Cada archivo de la documentación de la solicitud se abre con un clic en su nombre visible.
2. El indicador de carga tiene un texto con "Procesando".
3. El archivo sin vista previa ofrece "Descargar original" fuera de la ventana.
4. La ventana es un `dialog` con "Descargar original", "Imprimir", "Cerrar" y, solo en 3D, "Restablecer vista".
5. Visor de PDF: muestra "1 / 2" (o "1 de 2") y un botón "Página siguiente" (o "Siguiente").
6. Visor de imagen: un `img` y un botón "Acercar" (o "Ampliar" / "Zoom") que agranda la imagen.
7. Carga diferida: three y pdf.js se reconocen por la URL de sus módulos en el servidor de Vite.
8. Imprimir 2D: un `iframe` oculto aparece recién al tocar "Imprimir"; `print()` se cuenta con un reemplazo puesto en `window.top`.
9. El ítem 3 de COT-120-2 tiene vinculada "tapa-inspeccion.png".
10. El archivo en procesamiento queda listo en menos de 20 s.

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 17 (cubren 19 escenarios) | 12 (cubren 19 escenarios; el 68 queda sin test) |
| Escenarios sin test (—) o ya cubiertos (→) | 59 | 59 + el 68 |

## Revisión manual

- Impresión a escala de un plano 2D.
- Memoria liberada al cerrar el visor 3D (DevTools › Memory, abrir y cerrar varias veces).
- three.js y pdf.js fuera del bundle inicial (salida de `vite build`). Verificado en el paso 11: three, pdf.js, su worker, los loaders y Draco en archivos aparte.
- El ícono del tipo de archivo en un archivo sin vista previa (no tiene rótulo accesible; en la semilla ningún plano de ítem queda sin vista previa).
- Imprimir un PDF en un navegador sin visor de PDF (`printPdfAsImages`): el navegador de los E2E (Chromium completo) tiene visor, así que ese camino no lo recorre ningún test.
