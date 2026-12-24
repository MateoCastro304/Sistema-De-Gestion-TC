// Archivos de la documentación de las solicitudes (DTC-245, §3.15): miniaturas,
// ventana "Ver en grande" con sus visores, descarga del original e impresión.
// La subida es de la solicitud (HU-13).
export { fileKeys } from './api/files.keys'
export { useFileDownload, useFileStatus } from './api/files.queries'
export { DownloadOriginalButton } from './components/DownloadOriginalButton'
export { FileThumbnail } from './components/FileThumbnail'
export { FileViewerModal } from './components/FileViewerModal'
export { FileIcon } from './components/FileIcon'
export { saveFile } from './utils/download'
export { fileTypeIcon, formatFileSize } from './utils/fileText'
export type { FileDownload, FilePreview, FilePrintable, FileResource, PreviewFormat } from './types/file'
