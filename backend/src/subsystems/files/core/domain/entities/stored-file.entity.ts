import { FileBelongsToOtherPart } from '../errors/file-belongs-to-other-part.error';
import { FileNotFound } from '../errors/file-not-found.error';
import { FileNotInRequest } from '../errors/file-not-in-request.error';

/** Entidad del sistema a la que pertenece un archivo (referencia polimórfica de `file`). */
export type FileOwner = {
  entityType: 'QUOTE_REQUEST' | 'PART' | 'QUOTE' | 'WORK_ORDER';
  entityId: number;
};

/**
 * Tipo de documento del archivo; espeja `document_type_enum`. `PURCHASE_ORDER` (documento de la orden de compra) y
 * `QUOTE_DOCUMENT` (PDF de la cotización) se suman en el Sprint 4.
 */
export type FileDocumentType =
  'REQUEST_PDF' | 'DRAWING' | 'PATTERN_PHOTO' | 'MODEL_3D' | 'PURCHASE_ORDER' | 'QUOTE_DOCUMENT';

export type FilePreviewStatus = 'PROCESSING' | 'READY' | 'NO_PREVIEW';

/** Familia del archivo según su extensión (contrato, FileCategory). */
export type FileCategory = 'TWO_D' | 'THREE_D' | 'IMAGE';

export type NewStoredFile = {
  id: string;
  bucket: string;
  owner: FileOwner;
  documentType: FileDocumentType;
  originalName: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  uploadedByUserId: number;
  createdAt: Date;
};

export type StoredFileSnapshot = NewStoredFile & {
  key: string;
  uploadConfirmedAt: Date | null;
  previewStatus: FilePreviewStatus;
  /** Pieza a la que se asoció al vincularlo a un ítem; como máximo una (D-94). */
  partId: number | null;
  /** Claves de los derivados de la vista previa; las escribe el procesamiento, no la subida. */
  thumbnailKey: string | null;
  printableKey: string | null;
};

/**
 * Un archivo guardado en el almacenamiento de objetos. Nace sin confirmar: el
 * cliente lo sube con una URL firmada y después confirma la subida. Un archivo
 * confirmado de una solicitud se puede asociar a una pieza al cotizarla.
 */
export class StoredFile {
  /** Cuánto vale la URL firmada de subida. */
  static readonly UPLOAD_URL_SECONDS = 30 * 60;

  /** Cuánto se conserva un registro sin confirmar (D-87). */
  static readonly UNCONFIRMED_RETENTION_HOURS = 24;

  private static readonly IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png'];
  private static readonly TWO_D_EXTENSIONS = ['pdf', 'dwg', 'dxf'];

  private constructor(private fields: StoredFileSnapshot) {}

  static create(input: NewStoredFile): StoredFile {
    return new StoredFile({
      ...input,
      // La columna exige el nombre sin espacios en los extremos.
      originalName: input.originalName.trim(),
      key: `files/${input.id}/original`,
      uploadConfirmedAt: null,
      previewStatus: 'PROCESSING',
      partId: null,
      thumbnailKey: null,
      printableKey: null,
    });
  }

  static reconstruct(snapshot: StoredFileSnapshot): StoredFile {
    return new StoredFile({ ...snapshot });
  }

  /** Un registro sin confirmar creado en este instante o antes ya cumplió su plazo. */
  static abandonedUpTo(now: Date): Date {
    return new Date(now.getTime() - StoredFile.UNCONFIRMED_RETENTION_HOURS * 3600 * 1000);
  }

  belongsTo(owner: FileOwner): boolean {
    return this.fields.owner.entityType === owner.entityType && this.fields.owner.entityId === owner.entityId;
  }

  isConfirmed(): boolean {
    return this.fields.uploadConfirmedAt !== null;
  }

  /** La URL de subida vale hasta los 30 minutos inclusive; vence al superarlos. */
  isUploadUrlExpired(now: Date): boolean {
    return now.getTime() - this.fields.createdAt.getTime() > StoredFile.UPLOAD_URL_SECONDS * 1000;
  }

  /** `true` si lo subido tiene el tamaño declarado (que nunca supera los 50 MB). */
  matchesUpload(uploadedSizeBytes: number): boolean {
    return uploadedSizeBytes === this.fields.sizeBytes;
  }

  /** La clave definitiva de un intento de confirmación: cada uno escribe la suya. */
  keptKeyFor(attemptId: string): string {
    return `files/${this.fields.id}/${attemptId}/original`;
  }

  /** Al confirmarse, el archivo pasa a ser la copia definitiva: otro contenedor y otra clave. */
  confirmUpload(now: Date, bucket: string, key: string): void {
    this.fields = { ...this.fields, uploadConfirmedAt: now, bucket, key };
  }

  /**
   * Asocia el archivo a la pieza al vincularlo a un ítem. Rechaza el que no esté confirmado, sea de otra solicitud o
   * ya sea de otra pieza. Si ya es de esa misma pieza no cambia nada.
   */
  linkToPart(quoteRequestId: number, partId: number): void {
    if (!this.isConfirmed()) {
      throw new FileNotFound(this.fields.id);
    }
    if (!this.belongsTo({ entityType: 'QUOTE_REQUEST', entityId: quoteRequestId })) {
      throw new FileNotInRequest(this.fields.id);
    }
    if (this.fields.partId !== null && this.fields.partId !== partId) {
      throw new FileBelongsToOtherPart(this.fields.id);
    }
    this.fields = { ...this.fields, partId };
  }

  getCategory(): FileCategory {
    if (StoredFile.IMAGE_EXTENSIONS.includes(this.fields.extension)) return 'IMAGE';
    return StoredFile.TWO_D_EXTENSIONS.includes(this.fields.extension) ? 'TWO_D' : 'THREE_D';
  }

  /** Clave de la miniatura, solo si la vista previa está lista. */
  readyThumbnailKey(): string | null {
    return this.fields.previewStatus === 'READY' ? this.fields.thumbnailKey : null;
  }

  hasPrintable(): boolean {
    return this.fields.printableKey !== null;
  }

  /** Copia de los datos, para persistirlos. */
  toSnapshot(): StoredFileSnapshot {
    return { ...this.fields };
  }

  getId(): string {
    return this.fields.id;
  }

  getKey(): string {
    return this.fields.key;
  }

  getMimeType(): string {
    return this.fields.mimeType;
  }

  getDocumentType(): FileDocumentType {
    return this.fields.documentType;
  }

  getOriginalName(): string {
    return this.fields.originalName;
  }

  getExtension(): string {
    return this.fields.extension;
  }

  getSizeBytes(): number {
    return this.fields.sizeBytes;
  }

  getPreviewStatus(): FilePreviewStatus {
    return this.fields.previewStatus;
  }

  getPartId(): number | null {
    return this.fields.partId;
  }
}
