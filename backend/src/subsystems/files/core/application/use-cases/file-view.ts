import type {
  FileCategory,
  FileDocumentType,
  FilePreviewStatus,
  StoredFile,
} from '../../domain/entities/stored-file.entity';

/** Lo que `files` informa de un archivo a quien lo consume: datos, no la entidad. */
export type FileView = {
  id: string;
  entityId: number;
  documentType: FileDocumentType;
  category: FileCategory;
  fileName: string;
  extension: string;
  sizeBytes: number;
  status: FilePreviewStatus;
  hasPrintable: boolean;
};

export class FileViewMapper {
  static from(file: StoredFile): FileView {
    const snapshot = file.toSnapshot();
    return {
      id: snapshot.id,
      entityId: snapshot.owner.entityId,
      documentType: snapshot.documentType,
      category: file.getCategory(),
      fileName: snapshot.originalName,
      extension: snapshot.extension,
      sizeBytes: snapshot.sizeBytes,
      status: snapshot.previewStatus,
      hasPrintable: snapshot.hasPrintable,
    };
  }
}
