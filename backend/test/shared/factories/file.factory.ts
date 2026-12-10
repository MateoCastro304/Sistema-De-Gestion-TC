import { randomUUID } from 'node:crypto';

import { KEPT_BUCKET, UPLOADS_BUCKET } from '../fakes/file-storage.fake';
import { getPrisma } from '../harness/test-app';

export type DocumentTypeName = 'REQUEST_PDF' | 'DRAWING' | 'PATTERN_PHOTO' | 'MODEL_3D';

/** Cuerpo de `POST /quotation-requests/{requestId}/documents`. No toca la base. */
export function aFileBody(overrides: Record<string, unknown> = {}) {
  return {
    type: 'DRAWING',
    fileName: 'EDA-PL-1043 Eje.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 245760,
    ...overrides,
  };
}

type FileOverrides = {
  requestId: number;
  /** Usuario existente (`api.userId`): quien lo subió. */
  userId: number;
  documentType?: DocumentTypeName;
  fileName?: string;
  sizeBytes?: number;
  confirmed?: boolean;
};

/** Guarda el archivo de una solicitud, con la vista previa en `PROCESSING`. */
export async function createFile(overrides: FileOverrides) {
  const id = randomUUID();
  const confirmed = overrides.confirmed ?? true;
  const fileName = overrides.fileName ?? 'plano.pdf';
  const previewStatus = await getPrisma().status.findUniqueOrThrow({
    where: { scope_name: { scope: 'PREVIEW', name: 'PROCESSING' } },
  });

  return getPrisma().file.create({
    data: {
      id,
      s3Bucket: confirmed ? KEPT_BUCKET : UPLOADS_BUCKET,
      s3Key: confirmed ? `files/${id}/${randomUUID()}/original` : `files/${id}/original`,
      originalName: fileName,
      extension: fileName.slice(fileName.lastIndexOf('.') + 1).toLowerCase(),
      mimeType: 'application/pdf',
      sizeBytes: BigInt(overrides.sizeBytes ?? 245760),
      documentType: overrides.documentType ?? 'DRAWING',
      entityType: 'QUOTE_REQUEST',
      entityId: overrides.requestId,
      uploadedByUserId: overrides.userId,
      uploadConfirmedAt: confirmed ? new Date() : null,
      previewStatusId: previewStatus.id,
    },
  });
}

/** Lleva la creación de un registro al pasado: así vencen la URL de subida y el plazo de limpieza. */
export async function ageFile(fileId: string, milliseconds: number): Promise<void> {
  await getPrisma().file.update({
    where: { id: fileId },
    data: { createdAt: new Date(Date.now() - milliseconds) },
  });
}
