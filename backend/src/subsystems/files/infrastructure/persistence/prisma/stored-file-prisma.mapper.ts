import { Prisma } from '../../../../../generated/prisma/client';
import { FilePreviewStatus, StoredFile } from '../../../core/domain/entities/stored-file.entity';

export type StoredFileRow = Prisma.FileGetPayload<{ include: { previewStatus: true } }>;

export class StoredFilePrismaMapper {
  static toDomain(row: StoredFileRow): StoredFile {
    return StoredFile.reconstruct({
      id: row.id,
      bucket: row.s3Bucket,
      key: row.s3Key,
      owner: { entityType: row.entityType, entityId: row.entityId },
      documentType: row.documentType,
      originalName: row.originalName,
      extension: row.extension,
      mimeType: row.mimeType,
      sizeBytes: Number(row.sizeBytes),
      uploadedByUserId: row.uploadedByUserId,
      createdAt: row.createdAt,
      uploadConfirmedAt: row.uploadConfirmedAt,
      previewStatus: row.previewStatus.name as FilePreviewStatus,
      partId: row.partId,
      thumbnailKey: row.thumbnailKey,
      printableKey: row.printableKey,
    });
  }

  /** El estado se enlaza por `(scope, name)`, nunca por id (ADR-016). */
  static toCreateData(file: StoredFile): Prisma.FileCreateInput {
    const snapshot = file.toSnapshot();
    return {
      id: snapshot.id,
      s3Bucket: snapshot.bucket,
      s3Key: snapshot.key,
      originalName: snapshot.originalName,
      extension: snapshot.extension,
      mimeType: snapshot.mimeType,
      sizeBytes: BigInt(snapshot.sizeBytes),
      documentType: snapshot.documentType,
      entityType: snapshot.owner.entityType,
      entityId: snapshot.owner.entityId,
      uploadConfirmedAt: snapshot.uploadConfirmedAt,
      createdAt: snapshot.createdAt,
      uploadedBy: { connect: { id: snapshot.uploadedByUserId } },
      previewStatus: { connect: { scope_name: { scope: 'PREVIEW', name: snapshot.previewStatus } } },
    };
  }
}
