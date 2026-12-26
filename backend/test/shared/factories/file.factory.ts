import { randomUUID } from 'node:crypto';

import { DocumentType } from '../../../src/generated/prisma/enums';
import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { FakeFileStorage, KEPT_BUCKET, UPLOADS_BUCKET } from '../fakes/file-storage.fake';
import { getPrisma } from '../harness/test-app';
import type { ProviderOverride } from '../harness/test-app';

/** Reemplazo del almacenamiento: las URLs firmadas de lectura salen como `https://files.test/<key>`. */
export const FILE_STORAGE_OVERRIDE: ProviderOverride = {
  provide: FileStoragePort,
  useValue: new FakeFileStorage(),
};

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

type RequestFileOverrides = {
  requestId: number;
  /** Usuario existente (`api.userId`): quien lo subió. */
  userId: number;
  documentType?: DocumentTypeName;
  fileName?: string;
  sizeBytes?: number;
  confirmed?: boolean;
};

/** Guarda el archivo de una solicitud recién subido, con la vista previa en `PROCESSING`. */
export async function createRequestFile(overrides: RequestFileOverrides) {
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

/** Lleva la confirmación de la subida al pasado: desde ahí cuenta el plazo de un documento sin usar. */
export async function ageUploadConfirmation(fileId: string, milliseconds: number): Promise<void> {
  await getPrisma().file.update({
    where: { id: fileId },
    data: { uploadConfirmedAt: new Date(Date.now() - milliseconds) },
  });
}

type ItemFileOverrides = {
  /** Solicitud dueña del archivo. */
  quoteRequestId: number;
  uploadedByUserId: number;
  /** Pieza a la que ya quedó asociado. Por defecto, ninguna. */
  partId?: number | null;
  documentType?: DocumentType;
  originalName?: string;
  extension?: string;
  /** Estado de la vista previa. Por defecto `READY`. */
  previewStatus?: 'PROCESSING' | 'READY' | 'NO_PREVIEW';
  /** Formato de la vista de un archivo `READY`. Por defecto `PDF`. */
  previewFormat?: 'PDF' | 'GLB' | 'IMAGE';
  /** Clave del PDF imprimible de un modelo 3D. Por defecto, ninguno. */
  printableKey?: string | null;
  /** Subida confirmada. Por defecto sí; con `false` queda sin confirmar. */
  confirmed?: boolean;
  /** Intentos de conversión ya hechos. */
  processingAttempts?: number;
  /** Instante en que un worker tomó el archivo. */
  processingLockedAt?: Date | null;
  /** Instante desde el que se puede reintentar. */
  nextAttemptAt?: Date | null;
};

let sequence = 0;

/**
 * Guarda con Prisma un archivo de una solicitud, como el que usa un ítem. Por defecto, confirmado y con la
 * vista previa lista (`READY`); con `previewStatus` distinto de `READY` no tiene miniatura ni vista.
 */
export async function createFile(overrides: ItemFileOverrides) {
  sequence += 1;
  const extension = overrides.extension ?? 'pdf';
  const statusName = overrides.previewStatus ?? 'READY';
  const ready = statusName === 'READY';
  const confirmed = overrides.confirmed ?? true;
  const previewStatus = await getPrisma().status.findUniqueOrThrow({
    where: { scope_name: { scope: 'PREVIEW', name: statusName } },
  });
  const base = `files/test-${sequence}-${Date.now()}`;

  return getPrisma().file.create({
    data: {
      s3Bucket: 'test-bucket',
      s3Key: `${base}/original.${extension}`,
      originalName: overrides.originalName ?? `plano-${sequence}.${extension}`,
      extension,
      mimeType: 'application/pdf',
      sizeBytes: 972800n,
      documentType: overrides.documentType ?? DocumentType.DRAWING,
      entityType: 'QUOTE_REQUEST',
      entityId: overrides.quoteRequestId,
      partId: overrides.partId ?? null,
      uploadedByUserId: overrides.uploadedByUserId,
      uploadConfirmedAt: confirmed ? new Date() : null,
      previewStatusId: previewStatus.id,
      previewFormat: ready ? (overrides.previewFormat ?? 'PDF') : null,
      thumbnailKey: ready ? `${base}/thumbnail.png` : null,
      previewKey: ready ? `${base}/preview.pdf` : null,
      printableKey: overrides.printableKey ?? null,
      ...(overrides.processingAttempts === undefined ? {} : { processingAttempts: overrides.processingAttempts }),
      ...(overrides.processingLockedAt === undefined ? {} : { processingLockedAt: overrides.processingLockedAt }),
      ...(overrides.nextAttemptAt === undefined ? {} : { nextAttemptAt: overrides.nextAttemptAt }),
    },
  });
}

/** Foto de los archivos y de la auditoría de descargas, para comparar antes y después de un pedido rechazado. */
export async function snapshotFilesDb() {
  const prisma = getPrisma();
  return {
    files: await prisma.file.findMany({ orderBy: { id: 'asc' } }),
    downloads: await prisma.fileDownload.findMany({ orderBy: { id: 'asc' } }),
  };
}
