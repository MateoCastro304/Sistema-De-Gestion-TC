# Archivos: miniaturas, vista previa, descarga e impresión (DTC-245)

Cómo se ven los archivos de la documentación de las solicitudes: la miniatura, la ventana "Ver en grande" con su visor (PDF, 3D o imagen), "Descargar original" e "Imprimir". La fuente de verdad es el contrato vigente (`docs/api-contract/API_CONTRACT_SPRINT_<n>.md` con el `<n>` más alto), §3.15, y la task `docs/dominio/historias-de-usuario/sprint3/task-archivos-y-previsualizaciones.md`. La subida (`POST …/documents` y su `confirm`) es de la solicitud (HU-13); la conversión, del backend.

La feature no tiene pantallas propias: la usan "Plano del ítem" (`quotations/components/ItemDrawing.tsx`) y la documentación de la solicitud en la cotización (`quotations/components/RequestDocuments.tsx`). Solo para `ERP` y `EC`; para los demás, el archivo no existe (`404`, D-88).

## Cómo se ve un archivo según su estado

| Estado | Miniatura | Al tocarlo |
| --- | --- | --- |
| `PROCESSING` | Indicador "Procesando…" (`role="status"`). Se consulta `GET /files/{id}` cada 3 s hasta que cambia | Nada |
| `READY` | La imagen de la miniatura | Abre "Ver en grande" |
| `NO_PREVIEW` | El ícono de su tipo (PDF, plano, foto o 3D) con la extensión | No abre la ventana: solo "Descargar original" |

## Ventana "Ver en grande"

| Qué | Cómo | Dónde |
| --- | --- | --- |
| Vista | `GET /files/{id}/preview` recién al abrir, sin caché: cada apertura pide una URL firmada nueva (D-84). Según `previewFormat`, el visor de PDF, de 3D o de imagen | `components/FileViewerModal.tsx` |
| PDF | pdf.js dibuja la hoja entera en un `canvas`, con "Página anterior" / "Página siguiente" y "n / N" si tiene más de una, y "Alejar" / "Acercar" | `components/PdfViewer.tsx`, `ZoomControls.tsx`, `utils/pdfjs.ts` |
| 3D | three.js con el GLB (con o sin Draco): gira solo hasta que se lo toca (no si el sistema pide menos movimiento), se gira y acerca con el mouse, "Restablecer vista" | `components/ModelViewer.tsx`, `utils/threeScene.ts` |
| Imagen | La imagen ajustada al ancho, con "Alejar" / "Acercar" | `components/ImageViewer.tsx` |
| Pie | Tamaño · extensión · de dónde sale la vista ("Vista del PDF original.", "…(convertido a PDF).", "…convertido a un formato liviano para la web") | `utils/fileText.ts` |
| Botones | "Descargar original", "Imprimir", "Restablecer vista" (solo 3D) y "Cerrar". "Imprimir" y "Restablecer vista" esperan a que el visor termine de cargar | `FileViewerModal.tsx` |

three.js y pdf.js se cargan con `import()` recién al abrir un visor: no están en el bundle inicial. El decodificador de Draco es el que trae three (`three/examples/jsm/libs/draco/`): Vite lo empaqueta solo y se pide recién al abrir un 3D con Draco.

## PDF por URL firmada

`PdfPreviewModal` muestra un PDF que no es un archivo de `/files`: el informe de una cotización (`POST /quotations/{id}/report`, CU-20, D-108). Recibe el título, el nombre y la URL; usa el mismo visor de PDF y la misma impresión, y "Descargar PDF" trae el PDF a un `blob:` y lo guarda con el nombre dado (`downloadPdf`, `utils/download.ts`): con la URL firmada de S3, de otro origen, el navegador ignoraría `download`. Si el almacenamiento no permite traerlo desde la app, cae a un enlace directo a la URL.

## Descargar e imprimir

- **Descargar original:** `GET /files/{id}/download` en cada clic (cada pedido queda en la auditoría, D-89) y un enlace con `download`. En cualquier estado, también `NO_PREVIEW`. `components/DownloadOriginalButton.tsx`, `utils/download.ts`.
- **Imprimir** (`utils/print.ts`), siempre con un `iframe` oculto y el diálogo de impresión del navegador:
  - **Imagen:** la imagen en una hoja.
  - **PDF (2D):** si el navegador tiene visor de PDF (`navigator.pdfViewerEnabled`), el PDF se baja a un `blob:` y se imprime tal cual. Si no lo tiene, pdf.js dibuja cada hoja a 150 dpi y se imprimen como imágenes del tamaño real de la hoja. Bajarlo con `fetch` necesita que S3 permita CORS desde el dominio del sistema.
  - **3D:** con `hasPrintable`, `GET /files/{id}/printable` y se imprime ese PDF; sin él (o si responde `PRINTABLE_NOT_AVAILABLE`), una captura de la vista del visor. Mientras se prepara, el 3D deja de dibujarse.

## Tests

| Archivo | Tests | Plan |
| --- | --- | --- |
| `e2e/files/previews/previews.e2e.spec.ts` | 12, `@sprint3` | `.claude/plans/DTC-245/tests-front.md` |

## Qué hace cada archivo

| Archivo | Para qué sirve |
| --- | --- |
| `types/file.ts` | `FileResource` (estado, miniatura, `hasPrintable`), `FilePreview`, `FilePrintable`, `FileDownload`, `PreviewFormat` |
| `types/viewer.ts` | `ViewerHandle`: lo que cada visor le da a la ventana (`print` y, el 3D, `reset`) |
| `api/files.api.ts` | `GET /files/{id}`, `/preview`, `/printable` y `/download` |
| `api/files.keys.ts`, `api/files.queries.ts` | Claves y hooks: `useFileStatus` (consulta mientras procesa), `useFilePreview`, `useFilePrintable`, `useFileDownload` |
| `api/files.db.ts`, `api/files.mocks.ts`, `api/mock-assets/` | Mocks y sus archivos de ejemplo (ver `docs/arquitectura/frontend-mocks.md`) |
| `components/FileThumbnail.tsx` | La miniatura según el estado |
| `components/FileViewerModal.tsx` | La ventana "Ver en grande" |
| `components/PdfPreviewModal.tsx` | La ventana de un PDF que llega por URL firmada y no es un archivo de `/files` (el informe de una cotización, CU-20): el visor de PDF, el nombre al pie, "Descargar PDF", "Imprimir" y "Cerrar" |
| `components/PdfViewer.tsx`, `ModelViewer.tsx`, `ImageViewer.tsx`, `ZoomControls.tsx` | Los visores |
| `components/DownloadOriginalButton.tsx`, `FileIcon.tsx` | El botón de descarga y los íconos de la ventana |
| `utils/fileText.ts` | Tamaño legible, el ícono del tipo de archivo y el pie de la vista |
| `utils/print.ts`, `utils/download.ts` | Imprimir y descargar |
| `utils/pdfjs.ts`, `utils/threeScene.ts` | La carga de pdf.js y la escena de three.js (cámara, luces, controles, captura y liberación de recursos) |

Los errores de la API se muestran con los textos fijos de la pantalla ("No se pudo abrir la vista del archivo.", "No se pudo descargar el archivo.", "No se pudo imprimir el archivo."): el contrato no da textos para los `code` de §3.15.
