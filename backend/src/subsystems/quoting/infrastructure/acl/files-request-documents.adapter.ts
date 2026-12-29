import { Injectable } from '@nestjs/common';
import { ConfirmFileUpload } from '../../../files/core/application/use-cases/confirm-file-upload.use-case';
import { EnsureFileOwned } from '../../../files/core/application/use-cases/ensure-file-owned.use-case';
import type { OwnedFileView } from '../../../files/core/application/use-cases/file-view';
import { ListConfirmedFiles } from '../../../files/core/application/use-cases/list-confirmed-files.use-case';
import { RegisterFileUpload } from '../../../files/core/application/use-cases/register-file-upload.use-case';
import {
  DocumentRegistration,
  NewRequestDocument,
  RequestDocument,
  RequestDocuments,
} from '../../core/domain/ports/request-documents.port';
import type { DocumentType } from '../../core/domain/value-objects/document-type';

/** La documentación de una solicitud son los archivos de `files` que le pertenecen. */
@Injectable()
export class FilesRequestDocumentsAdapter extends RequestDocuments {
  private static readonly OWNER_TYPE = 'QUOTE_REQUEST';

  /** Los tipos de documento que admite una solicitud; `files` guarda además los de otras entidades (Sprint 4). */
  private static readonly REQUEST_DOCUMENT_TYPES: readonly string[] = [
    'REQUEST_PDF',
    'DRAWING',
    'PATTERN_PHOTO',
    'MODEL_3D',
  ] satisfies DocumentType[];

  constructor(
    private readonly registerFileUpload: RegisterFileUpload,
    private readonly confirmFileUpload: ConfirmFileUpload,
    private readonly ensureFileOwned: EnsureFileOwned,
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

  async ensureBelongs(requestId: number, documentId: string): Promise<void> {
    await this.ensureFileOwned.execute({ owner: this.ownerOf(requestId), fileId: documentId });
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

  private toDocument(file: OwnedFileView): RequestDocument {
    const { entityId, type, ...data } = file;
    return { ...data, type: this.requestDocumentType(type), requestId: entityId };
  }

  /** Un archivo de una solicitud con otro tipo es un dato corrupto: no se oculta, se informa. */
  private requestDocumentType(type: string): DocumentType {
    if (!FilesRequestDocumentsAdapter.REQUEST_DOCUMENT_TYPES.includes(type)) {
      throw new Error(`Una solicitud no admite documentos de tipo ${type}`);
    }
    return type as DocumentType;
  }
}
