import { Injectable } from '@nestjs/common';
import { ConfirmFileUpload } from '../../../files/core/application/use-cases/confirm-file-upload.use-case';
import type { OwnedFileView } from '../../../files/core/application/use-cases/file-view';
import { HoldFile } from '../../../files/core/application/use-cases/hold-file.use-case';
import { ListConfirmedFiles } from '../../../files/core/application/use-cases/list-confirmed-files.use-case';
import { PurgeUnusedFiles } from '../../../files/core/application/use-cases/purge-unused-files.use-case';
import { RegisterFileUpload } from '../../../files/core/application/use-cases/register-file-upload.use-case';
import {
  NewPurchaseOrderDocument,
  PurchaseOrderDocument,
  PurchaseOrderDocuments,
} from '../../core/domain/ports/purchase-order-documents.port';
import type { DocumentUploadTicket } from '../../core/domain/ports/request-documents.port';

/** El documento de la orden de compra es un archivo de `files` de tipo `PURCHASE_ORDER` que le pertenece a la cotización. */
@Injectable()
export class FilesPurchaseOrderDocumentsAdapter extends PurchaseOrderDocuments {
  private static readonly OWNER_TYPE = 'QUOTE';
  private static readonly DOCUMENT_TYPE = 'PURCHASE_ORDER';

  constructor(
    private readonly registerFileUpload: RegisterFileUpload,
    private readonly confirmFileUpload: ConfirmFileUpload,
    private readonly listConfirmedFiles: ListConfirmedFiles,
    private readonly holdFile: HoldFile,
    private readonly purgeUnusedFiles: PurgeUnusedFiles,
  ) {
    super();
  }

  async register(
    document: NewPurchaseOrderDocument,
  ): Promise<{ document: PurchaseOrderDocument; upload: DocumentUploadTicket }> {
    const { quotationId, ...file } = document;
    // No es exclusivo: el ERP puede subir otro documento si se equivocó con el primero.
    const result = await this.registerFileUpload.execute({
      ...file,
      owner: this.ownerOf(quotationId),
      documentType: FilesPurchaseOrderDocumentsAdapter.DOCUMENT_TYPE,
      exclusive: false,
    });
    if (result.outcome === 'SLOT_OCCUPIED') {
      // Sin grupo exclusivo no puede ocurrir: un resultado distinto es un defecto, no un caso del negocio.
      throw new Error('Registrar un documento de orden de compra no puede dejar el lugar ocupado');
    }
    return { document: this.toDocument(result.file), upload: result.upload };
  }

  /**
   * Un archivo de la cotización que no es un documento de orden de compra se trata como inexistente: `files` compara
   * el tipo antes de confirmar. Los errores de la confirmación (archivo inexistente, sin subir o de otro tamaño) pasan
   * tal cual.
   */
  async confirm(quotationId: number, documentId: string): Promise<PurchaseOrderDocument> {
    const file = await this.confirmFileUpload.execute({
      owner: this.ownerOf(quotationId),
      fileId: documentId,
      documentType: FilesPurchaseOrderDocumentsAdapter.DOCUMENT_TYPE,
    });
    return this.toDocument(file);
  }

  async find(quotationId: number, documentId: string): Promise<PurchaseOrderDocument | null> {
    const files = await this.listConfirmedFiles.execute({
      entityType: FilesPurchaseOrderDocumentsAdapter.OWNER_TYPE,
      entityIds: [quotationId],
    });
    const found = files.find(
      (file) => file.id === documentId && file.type === FilesPurchaseOrderDocumentsAdapter.DOCUMENT_TYPE,
    );
    return found ? this.toDocument(found) : null;
  }

  hold(quotationId: number, documentId: string): Promise<boolean> {
    return this.holdFile.execute({
      owner: this.ownerOf(quotationId),
      fileId: documentId,
      documentType: FilesPurchaseOrderDocumentsAdapter.DOCUMENT_TYPE,
    });
  }

  purgeUnused(
    confirmedUpTo: Date,
    findInUse: (documentIds: string[]) => Promise<string[]>,
  ): Promise<{ purged: number; failed: number }> {
    return this.purgeUnusedFiles.execute({
      documentType: FilesPurchaseOrderDocumentsAdapter.DOCUMENT_TYPE,
      confirmedUpTo,
      findInUse,
    });
  }

  private ownerOf(quotationId: number) {
    return { entityType: FilesPurchaseOrderDocumentsAdapter.OWNER_TYPE, entityId: quotationId } as const;
  }

  private toDocument(file: OwnedFileView): PurchaseOrderDocument {
    const { entityId, type, partId: _partId, ...data } = file;
    if (type !== FilesPurchaseOrderDocumentsAdapter.DOCUMENT_TYPE) {
      throw new Error(`Una orden de compra no admite documentos de tipo ${type}`);
    }
    return { ...data, type, quotationId: entityId };
  }
}
