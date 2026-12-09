import { Injectable } from '@nestjs/common';
import { ConfirmFileUpload } from '../../../files/core/application/use-cases/confirm-file-upload.use-case';
import type { FileView } from '../../../files/core/application/use-cases/file-view';
import { ListConfirmedFiles } from '../../../files/core/application/use-cases/list-confirmed-files.use-case';
import { RegisterFileUpload } from '../../../files/core/application/use-cases/register-file-upload.use-case';
import {
  DocumentRegistration,
  NewRequestDocument,
  RequestDocument,
  RequestDocuments,
} from '../../core/domain/ports/request-documents.port';

/** La documentación de una solicitud son los archivos de `files` que le pertenecen. */
@Injectable()
export class FilesRequestDocumentsAdapter extends RequestDocuments {
  private static readonly OWNER_TYPE = 'QUOTE_REQUEST';

  constructor(
    private readonly registerFileUpload: RegisterFileUpload,
    private readonly confirmFileUpload: ConfirmFileUpload,
    private readonly listConfirmedFiles: ListConfirmedFiles,
  ) {
    super();
  }

  async register(document: NewRequestDocument): Promise<DocumentRegistration> {
    const { requestId, type, ...file } = document;
    const result = await this.registerFileUpload.execute({
      ...file,
      owner: this.ownerOf(requestId),
      documentType: type,
    });

    if (result.outcome === 'SLOT_OCCUPIED') {
      return { outcome: 'SLOT_OCCUPIED' };
    }
    return { outcome: 'REGISTERED', document: this.toDocument(result.file), upload: result.upload };
  }

  /** Los errores de la confirmación (archivo inexistente, sin subir o de otro tamaño) pasan tal cual. */
  async confirm(requestId: number, documentId: string): Promise<RequestDocument> {
    return this.toDocument(
      await this.confirmFileUpload.execute({ owner: this.ownerOf(requestId), fileId: documentId }),
    );
  }

  async listConfirmed(requestIds: number[]): Promise<RequestDocument[]> {
    const files = await this.listConfirmedFiles.execute({
      entityType: FilesRequestDocumentsAdapter.OWNER_TYPE,
      entityIds: requestIds,
    });
    return files.map((file) => this.toDocument(file));
  }

  private ownerOf(requestId: number) {
    return { entityType: FilesRequestDocumentsAdapter.OWNER_TYPE, entityId: requestId } as const;
  }

  private toDocument(file: FileView): RequestDocument {
    const { entityId, documentType, ...data } = file;
    return { ...data, requestId: entityId, type: documentType };
  }
}
