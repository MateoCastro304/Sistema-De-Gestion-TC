import { FileBelongsToOtherPart } from '../errors/file-belongs-to-other-part.error';
import { FileNotFound } from '../errors/file-not-found.error';
import { FileNotInRequest } from '../errors/file-not-in-request.error';
import { FileNotPendingPreview } from '../errors/file-not-pending-preview.error';
import { PreviewNotAvailable } from '../errors/preview-not-available.error';
import { PreviewNotReady } from '../errors/preview-not-ready.error';
import { PrintableNotAvailable } from '../errors/printable-not-available.error';
import type { FileViewer } from '../value-objects/file-viewer.vo';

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

/** Formato de la vista web: PDF, GLB o la misma imagen (contrato, `PreviewFormat`). */
export type FilePreviewFormat = 'PDF' | 'GLB' | 'IMAGE';

/** Familia del archivo según su extensión (contrato, FileCategory). */
export type FileCategory = 'TWO_D' | 'THREE_D' | 'IMAGE' | 'OTHER';

/** Qué falló al preparar la vista previa: `DEFINITIVE` no se reintenta; `INFRASTRUCTURE` sí, con espera. */
export type PreviewFailureKind = 'DEFINITIVE' | 'INFRASTRUCTURE';

/** Lo que devuelve el conversor para un archivo: sus derivados ya escritos y el formato de la vista. */
export type PreviewOutcome = {
  previewFormat: FilePreviewFormat;
  thumbnailKey: string | null;
  previewKey: string;
  printableKey: string | null;
};

/** Dónde se escriben los derivados de un archivo: claves fijas, así un reintento sobrescribe y no duplica. */
export type PreviewTargets = {
  thumbnailKey: string;
  previewKey: string;
};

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

/** El procesamiento de la vista previa (ADR-017): resultado, intentos y bloqueo de quien lo toma. */
export type PreviewProcessingState = {
  previewFormat: FilePreviewFormat | null;
  previewKey: string | null;
  processedAt: Date | null;
  processingError: string | null;
  processingAttempts: number;
  processingLockedAt: Date | null;
  nextAttemptAt: Date | null;
};

export type StoredFileSnapshot = NewStoredFile &
  PreviewProcessingState & {
    key: string;
    uploadConfirmedAt: Date | null;
    previewStatus: FilePreviewStatus;
    /** Pieza a la que se asoció al vincularlo a un ítem; como máximo una (D-94). */
    partId: number | null;
    /** Claves de los derivados de la vista previa; las escribe el procesamiento, no la subida. */
    thumbnailKey: string | null;
    printableKey: string | null;
  };

/** Lo que se rehidrata: el estado del procesamiento puede faltar (un archivo que todavía no pasó por la cola). */
export type StoredFileData = Omit<StoredFileSnapshot, keyof PreviewProcessingState> & Partial<PreviewProcessingState>;

/**
 * Un archivo guardado en el almacenamiento de objetos. Nace sin confirmar: el
 * cliente lo sube con una URL firmada y después confirma la subida. Un archivo
 * confirmado de una solicitud se puede asociar a una pieza al cotizarla.
 *
 * Una vez confirmado entra a la cola de vistas previas (ADR-017): está en cola mientras su vista previa sigue en
 * `PROCESSING`. Cada intento lo toma con un bloqueo y lo cierra con un resultado o con una falla.
 */
export class StoredFile {
  /** Cuánto vale la URL firmada de subida. */
  static readonly UPLOAD_URL_SECONDS = 30 * 60;

  /** Cuánto se conserva un registro sin confirmar (D-87). */
  static readonly UNCONFIRMED_RETENTION_HOURS = 24;

  /** Cuatro intentos en total: el primero y tres reintentos (ADR-017). */
  static readonly MAX_PREVIEW_ATTEMPTS = 4;

  /** Espera después de cada intento fallido por infraestructura: 1, 5 y 15 minutos. */
  static readonly RETRY_DELAYS_MINUTES: readonly number[] = [1, 5, 15];

  /** Cuánto vale el bloqueo de quien procesa; vencido, otro puede retomar el archivo. */
  static readonly PREVIEW_LOCK_MINUTES = 10;

  /** El texto del error de una vista previa cabe en la columna `processing_error`. */
  private static readonly MAX_ERROR_LENGTH = 1000;

  private static readonly IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png'];
  private static readonly TWO_D_EXTENSIONS = ['pdf', 'dwg', 'dxf'];

  /** Formatos sin visor: nunca se procesan, solo se descargan. */
  private static readonly OTHER_EXTENSIONS = ['xlsx'];

  /** Formatos que no tienen conversor: se guardan y se descargan, sin vista previa. */
  private static readonly WITHOUT_CONVERTER_EXTENSIONS = ['sldprt'];

  /** Los cuatro grupos de la documentación de una solicitud; los otros tipos pertenecen a una cotización. */
  private static readonly REQUEST_DOCUMENT_TYPES: readonly FileDocumentType[] = [
    'REQUEST_PDF',
    'DRAWING',
    'PATTERN_PHOTO',
    'MODEL_3D',
  ];

  private static readonly PREVIEW_FORMAT_BY_CATEGORY: Record<Exclude<FileCategory, 'OTHER'>, FilePreviewFormat> = {
    TWO_D: 'PDF',
    THREE_D: 'GLB',
    IMAGE: 'IMAGE',
  };

  private constructor(private fields: StoredFileSnapshot) {}

  static create(input: NewStoredFile): StoredFile {
    return new StoredFile({
      ...input,
      // La columna exige el nombre sin espacios en los extremos.
      originalName: input.originalName.trim(),
      key: StoredFile.uploadKeyOf(input.id),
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
  }

  static reconstruct(data: StoredFileData): StoredFile {
    return new StoredFile({
      previewFormat: null,
      previewKey: null,
      processedAt: null,
      processingError: null,
      processingAttempts: 0,
      processingLockedAt: null,
      nextAttemptAt: null,
      ...data,
    });
  }

  /** Un registro sin confirmar creado en este instante o antes ya cumplió su plazo. */
  static abandonedUpTo(now: Date): Date {
    return new Date(now.getTime() - StoredFile.UNCONFIRMED_RETENTION_HOURS * 3600 * 1000);
  }

  /** Un bloqueo tomado en este instante o antes ya venció: a los 10 minutos exactos otro puede retomar. */
  static lockExpiredUpTo(now: Date): Date {
    return new Date(now.getTime() - StoredFile.PREVIEW_LOCK_MINUTES * 60 * 1000);
  }

  belongsTo(owner: FileOwner): boolean {
    return this.fields.owner.entityType === owner.entityType && this.fields.owner.entityId === owner.entityId;
  }

  isConfirmed(): boolean {
    return this.fields.uploadConfirmedAt !== null;
  }

  /** Lo ve quien tiene permiso de leer archivos, y solo si su subida se confirmó: antes no existe para nadie. */
  isVisibleTo(viewer: FileViewer): boolean {
    return this.isConfirmed() && viewer.canReadFiles();
  }

  /** La URL de subida vale hasta los 30 minutos inclusive; vence al superarlos. */
  isUploadUrlExpired(now: Date): boolean {
    return now.getTime() - this.fields.createdAt.getTime() > StoredFile.UPLOAD_URL_SECONDS * 1000;
  }

  /** La clave de lo que subió el cliente: en subidas, aun después de confirmar, hasta que el almacenamiento lo expira. */
  uploadKey(): string {
    return StoredFile.uploadKeyOf(this.fields.id);
  }

  /**
   * Lo que un archivo confirmado puede tener en el lugar definitivo: el original y sus derivados. Incluye las claves
   * donde escribe el conversor aunque no figuren guardadas, porque un intento a medias pudo dejarlas.
   */
  keptObjectKeys(): string[] {
    const { key, thumbnailKey, previewKey, printableKey } = this.fields;
    const targets = this.hasConverter() ? Object.values(this.previewTargets()) : [];
    const keys = [key, ...targets, thumbnailKey, previewKey, printableKey];
    return [...new Set(keys.filter((candidate): candidate is string => candidate !== null))];
  }

  /** `true` si lo subido tiene el tamaño declarado (que nunca supera los 50 MB). */
  matchesUpload(uploadedSizeBytes: number): boolean {
    return uploadedSizeBytes === this.fields.sizeBytes;
  }

  /** La clave definitiva de un intento de confirmación: cada uno escribe la suya. */
  keptKeyFor(attemptId: string): string {
    return `files/${this.fields.id}/${attemptId}/original`;
  }

  /**
   * Al confirmarse, el archivo pasa a ser la copia definitiva: otro contenedor y otra clave. Uno `OTHER` queda
   * directamente sin vista previa, sin pasar por la cola.
   */
  confirmUpload(now: Date, bucket: string, key: string): void {
    this.fields = { ...this.fields, uploadConfirmedAt: now, bucket, key };
    if (this.getCategory() === 'OTHER') {
      this.markWithoutConverter(now);
    }
  }

  /**
   * Asocia el archivo a la pieza al vincularlo a un ítem. Rechaza el que no esté confirmado, el que no sea un
   * documento de la solicitud (uno de una cotización no se vincula), el de otra solicitud y el de una pieza ajena.
   * Es ajena la que no es la del ítem ni una del mismo árbol (`treePartIds`: las piezas del ítem raíz y de sus
   * componentes). El que ya es de una pieza del árbol conserva la suya: el archivo es de la primera pieza (D-94).
   */
  linkToPart(quoteRequestId: number, partId: number, treePartIds: readonly number[] = []): void {
    if (!this.isConfirmed() || !StoredFile.REQUEST_DOCUMENT_TYPES.includes(this.fields.documentType)) {
      throw new FileNotFound(this.fields.id);
    }
    if (!this.belongsTo({ entityType: 'QUOTE_REQUEST', entityId: quoteRequestId })) {
      throw new FileNotInRequest(this.fields.id);
    }
    const current = this.fields.partId;
    if (current === null) {
      this.fields = { ...this.fields, partId };
      return;
    }
    if (current !== partId && !treePartIds.includes(current)) {
      throw new FileBelongsToOtherPart(this.fields.id);
    }
  }

  getCategory(): FileCategory {
    if (StoredFile.IMAGE_EXTENSIONS.includes(this.fields.extension)) return 'IMAGE';
    if (StoredFile.OTHER_EXTENSIONS.includes(this.fields.extension)) return 'OTHER';
    return StoredFile.TWO_D_EXTENSIONS.includes(this.fields.extension) ? 'TWO_D' : 'THREE_D';
  }

  /** Clave de la miniatura, solo si la vista previa está lista. */
  readyThumbnailKey(): string | null {
    return this.fields.previewStatus === 'READY' ? this.fields.thumbnailKey : null;
  }

  hasPrintable(): boolean {
    return this.fields.printableKey !== null;
  }

  // --- Vista previa -------------------------------------------------------------------------------------------

  /**
   * La clave y el formato de la vista web. Mientras se procesa, `PreviewNotReady`; sin vista previa,
   * `PreviewNotAvailable`.
   */
  previewDelivery(): { key: string; format: FilePreviewFormat; category: FileCategory } {
    this.assertPreviewResolved();
    const { previewKey, previewFormat } = this.fields;
    if (this.fields.previewStatus !== 'READY' || previewKey === null || previewFormat === null) {
      throw new PreviewNotAvailable();
    }
    return { key: previewKey, format: previewFormat, category: this.getCategory() };
  }

  /**
   * La clave del PDF imprimible. Mientras se procesa, `PreviewNotReady`; sin imprimible (el archivo no lo tiene o no
   * tiene vista previa), `PrintableNotAvailable`.
   */
  printableDelivery(): string {
    this.assertPreviewResolved();
    const { printableKey } = this.fields;
    if (this.fields.previewStatus !== 'READY' || printableKey === null) {
      throw new PrintableNotAvailable();
    }
    return printableKey;
  }

  // --- Cola de vistas previas (ADR-017) -----------------------------------------------------------------------

  /** En la cola: confirmado y con la vista previa sin resolver. */
  isPendingPreview(): boolean {
    return this.isConfirmed() && this.fields.previewStatus === 'PROCESSING';
  }

  /**
   * Le toca procesarse: está en la cola, ya pasó la espera de su último intento fallido y nadie lo tiene bloqueado
   * (o el bloqueo venció).
   */
  isDueForPreview(now: Date): boolean {
    if (!this.isPendingPreview()) return false;
    const { nextAttemptAt, processingLockedAt } = this.fields;
    if (nextAttemptAt !== null && nextAttemptAt.getTime() > now.getTime()) return false;
    return processingLockedAt === null || processingLockedAt.getTime() <= StoredFile.lockExpiredUpTo(now).getTime();
  }

  /** Su formato tiene conversor. Una extensión sin conversor (SLDPRT, XLSX) se guarda y se descarga, sin vista previa. */
  hasConverter(): boolean {
    return this.getCategory() !== 'OTHER' && !StoredFile.WITHOUT_CONVERTER_EXTENSIONS.includes(this.fields.extension);
  }

  /** Dónde escribe el conversor los derivados: `derivatives/{id}/…`, siempre las mismas claves. */
  previewTargets(): PreviewTargets {
    const category = this.getCategory();
    if (category === 'OTHER') {
      throw new PreviewNotAvailable();
    }
    const format = StoredFile.PREVIEW_FORMAT_BY_CATEGORY[category];
    const extensions: Record<FilePreviewFormat, string> = { PDF: 'pdf', GLB: 'glb', IMAGE: this.fields.extension };
    return {
      thumbnailKey: `derivatives/${this.fields.id}/thumbnail.png`,
      previewKey: `derivatives/${this.fields.id}/preview.${extensions[format]}`,
    };
  }

  /** Quien procesa lo toma: cuenta un intento y lo bloquea hasta cerrarlo. */
  beginPreviewAttempt(now: Date): void {
    this.assertPendingPreview();
    this.fields = {
      ...this.fields,
      processingAttempts: this.fields.processingAttempts + 1,
      processingLockedAt: now,
      nextAttemptAt: null,
    };
  }

  /**
   * El conversor terminó. Queda `READY` solo con miniatura, vista web y formato; un resultado sin miniatura no es una
   * vista previa lista (queda `NO_PREVIEW`).
   */
  completePreview(now: Date, outcome: PreviewOutcome): void {
    this.assertPendingPreview();
    if (outcome.thumbnailKey === null) {
      this.settleWithoutPreview(now, 'El conversor no generó la miniatura.');
      return;
    }
    this.fields = {
      ...this.fields,
      previewStatus: 'READY',
      previewFormat: outcome.previewFormat,
      previewKey: outcome.previewKey,
      thumbnailKey: outcome.thumbnailKey,
      printableKey: outcome.printableKey,
      processedAt: now,
      processingError: null,
      processingLockedAt: null,
      nextAttemptAt: null,
    };
  }

  /**
   * Un intento falló. Una falla `DEFINITIVE`, o la de infraestructura que agotó los intentos, deja el archivo sin
   * vista previa. La otra lo suelta con una espera de 1, 5 o 15 minutos.
   */
  failPreviewAttempt(now: Date, reason: string, kind: PreviewFailureKind): void {
    this.assertPendingPreview();
    const attempts = this.fields.processingAttempts;
    if (kind === 'DEFINITIVE' || attempts >= StoredFile.MAX_PREVIEW_ATTEMPTS) {
      this.settleWithoutPreview(now, reason);
      return;
    }
    const delayMinutes = StoredFile.RETRY_DELAYS_MINUTES[attempts - 1] ?? StoredFile.RETRY_DELAYS_MINUTES.at(-1) ?? 0;
    this.fields = {
      ...this.fields,
      processingError: StoredFile.fitError(reason),
      processingLockedAt: null,
      nextAttemptAt: new Date(now.getTime() + delayMinutes * 60 * 1000),
    };
  }

  /** El formato no tiene conversor: pasa directo a `NO_PREVIEW`, sin llamar a nadie y sin gastar intentos. */
  markWithoutConverter(now: Date): void {
    this.assertPendingPreview();
    this.settleWithoutPreview(now, `Formato sin conversor: ${this.fields.extension.toUpperCase()}`);
  }

  private settleWithoutPreview(now: Date, reason: string): void {
    this.fields = {
      ...this.fields,
      previewStatus: 'NO_PREVIEW',
      previewFormat: null,
      previewKey: null,
      thumbnailKey: null,
      printableKey: null,
      processedAt: now,
      processingError: StoredFile.fitError(reason),
      processingLockedAt: null,
      nextAttemptAt: null,
    };
  }

  private assertPendingPreview(): void {
    if (!this.isPendingPreview()) {
      throw new FileNotPendingPreview(this.fields.id);
    }
  }

  private assertPreviewResolved(): void {
    if (this.fields.previewStatus === 'PROCESSING') {
      throw new PreviewNotReady();
    }
  }

  private static uploadKeyOf(id: string): string {
    return `files/${id}/original`;
  }

  private static fitError(reason: string): string {
    return reason.slice(0, StoredFile.MAX_ERROR_LENGTH);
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
