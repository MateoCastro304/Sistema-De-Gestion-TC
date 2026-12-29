import type { DocumentType } from '../value-objects/document-type';

export type RequestDocument = {
  id: string;
  requestId: number;
  type: DocumentType;
  category: 'TWO_D' | 'THREE_D' | 'IMAGE' | 'OTHER';
  fileName: string;
  extension: string;
  sizeBytes: number;
  status: 'PROCESSING' | 'READY' | 'NO_PREVIEW';
  /** URL firmada de la miniatura, solo con la vista previa lista. */
  thumbnailUrl: string | null;
  hasPrintable: boolean;
  /** Pieza a la que se asoció al cotizar la solicitud. */
  partId: number | null;
};

export type DocumentUploadTicket = {
  url: string;
  headers: Record<string, string>;
  expiresAt: Date;
};

export type NewRequestDocument = {
  requestId: number;
  type: DocumentType;
  fileName: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  uploadedByUserId: number;
  /** La solicitud admite un solo documento de este grupo. */
  exclusive: boolean;
};

export type DocumentRegistration =
  { outcome: 'REGISTERED'; document: RequestDocument; upload: DocumentUploadTicket } | { outcome: 'SLOT_OCCUPIED' };

/** La documentación adjunta a las solicitudes. */
export abstract class RequestDocuments {
  abstract register(document: NewRequestDocument): Promise<DocumentRegistration>;

  /** Falla con el 404 del archivo si no existe o no es de la solicitud, haya confirmado o no su subida. */
  abstract ensureBelongs(requestId: number, documentId: string): Promise<void>;

  abstract confirm(requestId: number, documentId: string): Promise<RequestDocument>;

  /** Solo los de subida confirmada. */
  abstract listConfirmed(requestIds: number[]): Promise<RequestDocument[]>;
}
