import type { DocumentUploadTicket } from './request-documents.port';

export type PurchaseOrderDocument = {
  id: string;
  quotationId: number;
  type: 'PURCHASE_ORDER';
  category: 'TWO_D' | 'THREE_D' | 'IMAGE' | 'OTHER';
  fileName: string;
  extension: string;
  sizeBytes: number;
  status: 'PROCESSING' | 'READY' | 'NO_PREVIEW';
  /** URL firmada de la miniatura, solo con la vista previa lista. */
  thumbnailUrl: string | null;
  hasPrintable: boolean;
};

export type NewPurchaseOrderDocument = {
  quotationId: number;
  fileName: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  uploadedByUserId: number;
};

/** El documento de la orden de compra de una cotización: se sube antes de registrarla (D-109). */
export abstract class PurchaseOrderDocuments {
  /** Registra el archivo, sin confirmar, y entrega la URL para subirlo. */
  abstract register(document: NewPurchaseOrderDocument): Promise<{
    document: PurchaseOrderDocument;
    upload: DocumentUploadTicket;
  }>;

  /** Confirma que el contenido llegó. Confirmar dos veces devuelve el mismo resultado. */
  abstract confirm(quotationId: number, documentId: string): Promise<PurchaseOrderDocument>;

  /** El documento confirmado de esa cotización; `null` si no existe, no se confirmó o es de otra cotización. */
  abstract find(quotationId: number, documentId: string): Promise<PurchaseOrderDocument | null>;

  /**
   * Lo mismo que `find`, pero además bloquea el documento hasta que termine la transacción en curso, para que la
   * limpieza no lo borre mientras la orden empieza a usarlo. `false` si no está disponible.
   */
  abstract hold(quotationId: number, documentId: string): Promise<boolean>;

  /**
   * Elimina los documentos confirmados en `confirmedUpTo` o antes que nadie usa. `findInUse` responde cuáles de los
   * ids que recibe usa una orden. Uno que falla no frena a los demás.
   */
  abstract purgeUnused(
    confirmedUpTo: Date,
    findInUse: (documentIds: string[]) => Promise<string[]>,
  ): Promise<{ purged: number; failed: number }>;
}
