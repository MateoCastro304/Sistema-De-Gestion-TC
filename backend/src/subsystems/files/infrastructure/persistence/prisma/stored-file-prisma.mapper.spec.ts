import { StoredFile } from '../../../core/domain/entities/stored-file.entity';
import { StoredFilePrismaMapper, StoredFileRow } from './stored-file-prisma.mapper';

const CREATED_AT = new Date('2026-12-07T10:00:00.000Z');

const row: StoredFileRow = {
  id: '6f1c2a9e-0000-4000-8000-000000000001',
  s3Bucket: 'files',
  s3Key: 'files/6f1c2a9e-0000-4000-8000-000000000001/original',
  originalName: 'pedido.pdf',
  extension: 'pdf',
  mimeType: 'application/pdf',
  sizeBytes: 52_428_800n,
  documentType: 'REQUEST_PDF',
  entityType: 'QUOTE_REQUEST',
  entityId: 12,
  partId: null,
  uploadedByUserId: 3,
  uploadConfirmedAt: null,
  previewStatusId: 99,
  previewFormat: null,
  thumbnailKey: null,
  previewKey: null,
  printableKey: null,
  processingError: null,
  processedAt: null,
  processingAttempts: 0,
  processingLockedAt: null,
  nextAttemptAt: null,
  isActive: true,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  previewStatus: { id: 99, name: 'PROCESSING', scope: 'PREVIEW' },
};

describe('StoredFilePrismaMapper', () => {
  it('rehidrata el archivo, con el tamaño como número y el estado por su nombre', () => {
    expect(StoredFilePrismaMapper.toDomain(row).toSnapshot()).toEqual({
      id: row.id,
      bucket: 'files',
      key: row.s3Key,
      owner: { entityType: 'QUOTE_REQUEST', entityId: 12 },
      documentType: 'REQUEST_PDF',
      originalName: 'pedido.pdf',
      extension: 'pdf',
      mimeType: 'application/pdf',
      sizeBytes: 52_428_800,
      uploadedByUserId: 3,
      createdAt: CREATED_AT,
      uploadConfirmedAt: null,
      previewStatus: 'PROCESSING',
      partId: null,
      thumbnailKey: null,
      printableKey: null,
      previewFormat: null,
      previewKey: null,
      processedAt: null,
      processingError: null,
      processingAttempts: 0,
      processingLockedAt: null,
      nextAttemptAt: null,
    });
  });

  it('marca que hay imprimible cuando la fila tiene su clave', () => {
    const file = StoredFilePrismaMapper.toDomain({ ...row, printableKey: 'files/x/printable' });

    expect(file.hasPrintable()).toBe(true);
  });

  it('arma el alta enlazando el estado por alcance y nombre, y el usuario que subió', () => {
    const file = StoredFile.create({
      id: row.id,
      bucket: 'files',
      owner: { entityType: 'QUOTE_REQUEST', entityId: 12 },
      documentType: 'REQUEST_PDF',
      originalName: 'pedido.pdf',
      extension: 'pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1_024,
      uploadedByUserId: 3,
      createdAt: CREATED_AT,
    });

    expect(StoredFilePrismaMapper.toCreateData(file)).toEqual({
      id: row.id,
      s3Bucket: 'files',
      s3Key: row.s3Key,
      originalName: 'pedido.pdf',
      extension: 'pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1_024n,
      documentType: 'REQUEST_PDF',
      entityType: 'QUOTE_REQUEST',
      entityId: 12,
      uploadConfirmedAt: null,
      createdAt: CREATED_AT,
      uploadedBy: { connect: { id: 3 } },
      previewStatus: { connect: { scope_name: { scope: 'PREVIEW', name: 'PROCESSING' } } },
    });
  });
});
