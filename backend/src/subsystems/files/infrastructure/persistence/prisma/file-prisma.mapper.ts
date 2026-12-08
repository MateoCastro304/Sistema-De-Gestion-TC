import { File as FileRow, Status as StatusRow } from '../../../../../generated/prisma/client';
import { PreviewStatus, StoredFile } from '../../../core/domain/entities/stored-file.entity';

export type FileRowWithStatus = FileRow & { previewStatus: StatusRow };

export class FilePrismaMapper {
  static toDomain(row: FileRowWithStatus): StoredFile {
    return StoredFile.reconstruct({
      id: row.id,
      quoteRequestId: row.entityId,
      partId: row.partId,
      documentType: row.documentType,
      originalName: row.originalName,
      extension: row.extension,
      sizeBytes: Number(row.sizeBytes),
      confirmed: row.uploadConfirmedAt !== null,
      previewStatus: row.previewStatus.name as PreviewStatus,
      thumbnailKey: row.thumbnailKey,
      printableKey: row.printableKey,
    });
  }
}
