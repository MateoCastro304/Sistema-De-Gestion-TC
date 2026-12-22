import type { FileDownloadDelivery } from '../../core/application/use-cases/download-file.use-case';
import type { FilePreviewDelivery } from '../../core/application/use-cases/get-file-preview.use-case';
import type { FilePrintableDelivery } from '../../core/application/use-cases/get-file-printable.use-case';
import type { OwnedFileView } from '../../core/application/use-cases/file-view';

/** El recurso archivo (contrato §3.15): sin la entidad dueña. */
export type FileResponseBody = Omit<OwnedFileView, 'entityId'>;

export type FilePreviewResponseBody = {
  fileId: string;
  category: FilePreviewDelivery['category'];
  previewFormat: FilePreviewDelivery['previewFormat'];
  url: string;
  expiresAt: string;
};

export type FilePrintableResponseBody = { fileId: string; url: string; expiresAt: string };

export type FileDownloadResponseBody = { fileId: string; url: string; expiresAt: string; fileName: string };

export class FileResponse {
  static from(view: OwnedFileView): FileResponseBody {
    return {
      id: view.id,
      type: view.type,
      category: view.category,
      fileName: view.fileName,
      extension: view.extension,
      sizeBytes: view.sizeBytes,
      status: view.status,
      thumbnailUrl: view.thumbnailUrl,
      hasPrintable: view.hasPrintable,
      partId: view.partId,
    };
  }
}

export class FilePreviewResponse {
  static from(delivery: FilePreviewDelivery): FilePreviewResponseBody {
    return {
      fileId: delivery.fileId,
      category: delivery.category,
      previewFormat: delivery.previewFormat,
      url: delivery.url,
      expiresAt: delivery.expiresAt.toISOString(),
    };
  }
}

export class FilePrintableResponse {
  static from(delivery: FilePrintableDelivery): FilePrintableResponseBody {
    return { fileId: delivery.fileId, url: delivery.url, expiresAt: delivery.expiresAt.toISOString() };
  }
}

export class FileDownloadResponse {
  static from(delivery: FileDownloadDelivery): FileDownloadResponseBody {
    return {
      fileId: delivery.fileId,
      url: delivery.url,
      expiresAt: delivery.expiresAt.toISOString(),
      fileName: delivery.fileName,
    };
  }
}
