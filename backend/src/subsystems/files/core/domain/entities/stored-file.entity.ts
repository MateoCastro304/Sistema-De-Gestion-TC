import { FileBelongsToOtherPart } from '../errors/file-belongs-to-other-part.error';
import { FileNotFound } from '../errors/file-not-found.error';
import { FileNotInRequest } from '../errors/file-not-in-request.error';

export type DocumentKind = 'REQUEST_PDF' | 'DRAWING' | 'PATTERN_PHOTO' | 'MODEL_3D';
export type FileCategory = 'TWO_D' | 'THREE_D' | 'IMAGE';
export type PreviewStatus = 'PROCESSING' | 'READY' | 'NO_PREVIEW';

export type StoredFileProps = {
  id: string;
  quoteRequestId: number;
  partId: number | null;
  documentType: DocumentKind;
  originalName: string;
  extension: string;
  sizeBytes: number;
  confirmed: boolean;
  previewStatus: PreviewStatus;
  thumbnailKey: string | null;
  printableKey: string | null;
};

const THREE_D_EXTENSIONS = ['step', 'stp', 'iges', 'igs', 'sldprt', 'stl', 'obj'];
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png'];

/** Archivo guardado de una solicitud de cotización. Se asocia como máximo a una pieza (D-94). */
export class StoredFile {
  private constructor(private props: StoredFileProps) {}

  static reconstruct(props: StoredFileProps): StoredFile {
    return new StoredFile({ ...props });
  }

  /**
   * Asocia el archivo a la pieza al vincularlo a un ítem. Rechaza el que no esté confirmado, sea de otra solicitud o
   * ya sea de otra pieza. Si ya es de esa misma pieza no cambia nada.
   */
  linkToPart(quoteRequestId: number, partId: number): void {
    if (!this.props.confirmed) {
      throw new FileNotFound(this.props.id);
    }
    if (this.props.quoteRequestId !== quoteRequestId) {
      throw new FileNotInRequest(this.props.id);
    }
    if (this.props.partId !== null && this.props.partId !== partId) {
      throw new FileBelongsToOtherPart(this.props.id);
    }
    this.props.partId = partId;
  }

  /** Clase de vista previa; sale de la extensión (contrato, `FileCategory`). */
  category(): FileCategory {
    if (THREE_D_EXTENSIONS.includes(this.props.extension)) {
      return 'THREE_D';
    }
    return IMAGE_EXTENSIONS.includes(this.props.extension) ? 'IMAGE' : 'TWO_D';
  }

  /** Clave de la miniatura, solo si la vista previa está lista. */
  readyThumbnailKey(): string | null {
    return this.props.previewStatus === 'READY' ? this.props.thumbnailKey : null;
  }

  hasPrintable(): boolean {
    return this.props.printableKey !== null;
  }

  getId(): string {
    return this.props.id;
  }
  getQuoteRequestId(): number {
    return this.props.quoteRequestId;
  }
  getPartId(): number | null {
    return this.props.partId;
  }
  getDocumentType(): DocumentKind {
    return this.props.documentType;
  }
  getOriginalName(): string {
    return this.props.originalName;
  }
  getExtension(): string {
    return this.props.extension;
  }
  getSizeBytes(): number {
    return this.props.sizeBytes;
  }
  getPreviewStatus(): PreviewStatus {
    return this.props.previewStatus;
  }
  isConfirmed(): boolean {
    return this.props.confirmed;
  }
  getThumbnailKey(): string | null {
    return this.props.thumbnailKey;
  }
  getPrintableKey(): string | null {
    return this.props.printableKey;
  }
}
