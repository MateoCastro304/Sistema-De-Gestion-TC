import type { ConfirmFileUpload } from '../../../files/core/application/use-cases/confirm-file-upload.use-case';
import type { EnsureFileOwned } from '../../../files/core/application/use-cases/ensure-file-owned.use-case';
import type { OwnedFileView } from '../../../files/core/application/use-cases/file-view';
import type { ListConfirmedFiles } from '../../../files/core/application/use-cases/list-confirmed-files.use-case';
import type { RegisterFileUpload } from '../../../files/core/application/use-cases/register-file-upload.use-case';
import type { NewRequestDocument } from '../../core/domain/ports/request-documents.port';
import { FilesRequestDocumentsAdapter } from './files-request-documents.adapter';

const OWNER = { entityType: 'QUOTE_REQUEST', entityId: 12 };
const FILE: OwnedFileView = {
  id: 'c4d8e2f6-9a13-4b57-8c0d-2e4f6a8b0c12',
  entityId: 12,
  type: 'REQUEST_PDF',
  category: 'TWO_D',
  fileName: 'pedido.pdf',
  extension: 'pdf',
  sizeBytes: 100,
  status: 'PROCESSING',
  thumbnailUrl: null,
  hasPrintable: false,
  partId: null,
};
const DOCUMENT = {
  id: FILE.id,
  requestId: 12,
  type: 'REQUEST_PDF',
  category: 'TWO_D',
  fileName: 'pedido.pdf',
  extension: 'pdf',
  sizeBytes: 100,
  status: 'PROCESSING',
  thumbnailUrl: null,
  hasPrintable: false,
  partId: null,
};
const NEW_DOCUMENT: NewRequestDocument = {
  requestId: 12,
  type: 'REQUEST_PDF',
  fileName: 'pedido.pdf',
  extension: 'pdf',
  mimeType: 'application/pdf',
  sizeBytes: 100,
  uploadedByUserId: 2,
  exclusive: true,
};

describe('FilesRequestDocumentsAdapter', () => {
  const register = jest.fn();
  const confirm = jest.fn();
  const ensureOwned = jest.fn();
  const list = jest.fn();
  const documents = new FilesRequestDocumentsAdapter(
    { execute: register } as unknown as RegisterFileUpload,
    { execute: confirm } as unknown as ConfirmFileUpload,
    { execute: ensureOwned } as unknown as EnsureFileOwned,
    { execute: list } as unknown as ListConfirmedFiles,
  );

  beforeEach(() => jest.resetAllMocks());

  it('registra el archivo a nombre de la solicitud y devuelve la URL de subida', async () => {
    const upload = { url: 'https://storage.test/x', headers: {}, expiresAt: new Date(0) };
    register.mockResolvedValue({ outcome: 'REGISTERED', file: FILE, upload });

    await expect(documents.register(NEW_DOCUMENT)).resolves.toEqual({
      outcome: 'REGISTERED',
      document: DOCUMENT,
      upload,
    });
    expect(register).toHaveBeenCalledWith({
      owner: OWNER,
      documentType: 'REQUEST_PDF',
      fileName: 'pedido.pdf',
      extension: 'pdf',
      mimeType: 'application/pdf',
      sizeBytes: 100,
      uploadedByUserId: 2,
      exclusive: true,
    });
  });

  it('informa que el grupo está ocupado', async () => {
    register.mockResolvedValue({ outcome: 'SLOT_OCCUPIED' });

    await expect(documents.register(NEW_DOCUMENT)).resolves.toEqual({ outcome: 'SLOT_OCCUPIED' });
  });

  it('confirma un archivo de esa solicitud y deja pasar sus errores', async () => {
    const failure = new Error('sin subir');
    confirm.mockResolvedValueOnce(FILE).mockRejectedValueOnce(failure);

    await expect(documents.confirm(12, FILE.id)).resolves.toEqual(DOCUMENT);
    await expect(documents.confirm(12, FILE.id)).rejects.toBe(failure);
    expect(confirm).toHaveBeenCalledWith({ owner: OWNER, fileId: FILE.id });
  });

  it('comprueba que el archivo sea de esa solicitud y deja pasar el 404', async () => {
    ensureOwned.mockResolvedValue(undefined);
    await expect(documents.ensureBelongs(12, 'abc')).resolves.toBeUndefined();
    expect(ensureOwned).toHaveBeenCalledWith({ owner: OWNER, fileId: 'abc' });

    ensureOwned.mockRejectedValue(new Error('FILE_NOT_FOUND'));
    await expect(documents.ensureBelongs(12, 'otro')).rejects.toThrow('FILE_NOT_FOUND');
  });

  it('lista los confirmados de varias solicitudes', async () => {
    list.mockResolvedValue([FILE]);

    await expect(documents.listConfirmed([12, 13])).resolves.toEqual([DOCUMENT]);
    expect(list).toHaveBeenCalledWith({ entityType: 'QUOTE_REQUEST', entityIds: [12, 13] });
  });
});
