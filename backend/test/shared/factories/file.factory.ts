import { DocumentType } from '../../../src/generated/prisma/enums';
import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { getPrisma } from '../harness/test-app';
import type { ProviderOverride } from '../harness/test-app';

/** Reemplazo del almacenamiento: las URLs firmadas salen como `https://files.test/<key>`. */
export const FILE_STORAGE_OVERRIDE: ProviderOverride = {
  provide: FileStoragePort,
  useValue: {
    signedReadUrl: (key: string, _ttlSeconds: number): Promise<string> => Promise.resolve(`https://files.test/${key}`),
  },
};

type FileOverrides = {
  /** Solicitud dueña del archivo. */
  quoteRequestId: number;
  uploadedByUserId: number;
  /** Pieza a la que ya quedó asociado. Por defecto, ninguna. */
  partId?: number | null;
  documentType?: DocumentType;
  originalName?: string;
  extension?: string;
};

let sequence = 0;

/** Guarda con Prisma un archivo confirmado y con vista previa lista (estado `READY`). */
export async function createFile(overrides: FileOverrides) {
  sequence += 1;
  const extension = overrides.extension ?? 'pdf';
  const previewStatus = await getPrisma().status.findUniqueOrThrow({
    where: { scope_name: { scope: 'PREVIEW', name: 'READY' } },
  });

  return getPrisma().file.create({
    data: {
      s3Bucket: 'test-bucket',
      s3Key: `files/test-${sequence}-${Date.now()}/original.${extension}`,
      originalName: overrides.originalName ?? `plano-${sequence}.${extension}`,
      extension,
      mimeType: 'application/pdf',
      sizeBytes: 972800n,
      documentType: overrides.documentType ?? DocumentType.DRAWING,
      entityType: 'QUOTE_REQUEST',
      entityId: overrides.quoteRequestId,
      partId: overrides.partId ?? null,
      uploadedByUserId: overrides.uploadedByUserId,
      uploadConfirmedAt: new Date(),
      previewStatusId: previewStatus.id,
      previewFormat: 'PDF',
      thumbnailKey: `files/test-${sequence}-${Date.now()}/thumbnail.png`,
      previewKey: `files/test-${sequence}-${Date.now()}/preview.pdf`,
    },
  });
}
