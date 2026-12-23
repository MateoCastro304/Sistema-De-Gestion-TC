import type {
  FileCategory,
  FileDocumentType,
  FilePreviewStatus,
  StoredFile,
} from '../../domain/entities/stored-file.entity';
import type { FileStoragePort } from '../../domain/ports/file-storage.port';

/** El archivo tal como lo muestra la API (contrato, "El recurso archivo"): datos, no la entidad. */
export type FileView = {
  id: string;
  type: FileDocumentType;
  category: FileCategory;
  fileName: string;
  extension: string;
  sizeBytes: number;
  status: FilePreviewStatus;
  thumbnailUrl: string | null;
  hasPrintable: boolean;
  partId: number | null;
};

/** El archivo con la entidad a la que pertenece, para quien lista los de varias. */
export type OwnedFileView = FileView & { entityId: number };

/** Vigencia de la URL firmada de la miniatura: 1 hora (D-84). */
export const THUMBNAIL_TTL_SECONDS = 3600;

/** Vigencia de la URL firmada de la vista web y del PDF imprimible: 1 hora (D-84). */
export const PREVIEW_URL_TTL_SECONDS = 3600;

/** Vigencia de la URL firmada para descargar el original: 5 minutos (D-89). */
export const DOWNLOAD_URL_TTL_SECONDS = 300;

export class FileViewMapper {
  /** Sin miniatura: la de un archivo recién subido o confirmado, cuya vista previa todavía se procesa. */
  static from(file: StoredFile, thumbnailUrl: string | null = null): OwnedFileView {
    const snapshot = file.toSnapshot();
    return {
      id: snapshot.id,
      type: snapshot.documentType,
      category: file.getCategory(),
      fileName: snapshot.originalName,
      extension: snapshot.extension,
      sizeBytes: snapshot.sizeBytes,
      status: snapshot.previewStatus,
      thumbnailUrl,
      hasPrintable: file.hasPrintable(),
      partId: snapshot.partId,
      entityId: snapshot.owner.entityId,
    };
  }

  /** Con una URL nueva de la miniatura, si la vista previa está lista. */
  static async withThumbnail(file: StoredFile, storage: FileStoragePort): Promise<OwnedFileView> {
    const thumbnailKey = file.readyThumbnailKey();
    const thumbnailUrl = thumbnailKey ? await storage.signedReadUrl(thumbnailKey, THUMBNAIL_TTL_SECONDS) : null;
    return FileViewMapper.from(file, thumbnailUrl);
  }
}
