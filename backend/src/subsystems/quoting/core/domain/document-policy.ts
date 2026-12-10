import type { ErrorDetail } from '../../../../shared/domain/errors/error-detail';
import { InvalidDocument } from './errors/invalid-document.error';
import type { DocumentType } from './value-objects/document-type';

export type DocumentCandidate = {
  type: DocumentType;
  fileName: string;
  sizeBytes: number;
};

type TypeRules = {
  extensions: readonly string[];
  /** Cómo se nombran los formatos admitidos en el mensaje al usuario. */
  admitted: string;
  single: boolean;
};

/** Qué archivos admite cada grupo de documentación (contrato, DocumentType; RNF07). */
export class DocumentPolicy {
  static readonly MAX_SIZE_BYTES = 52_428_800;
  private static readonly MAX_FILE_NAME_LENGTH = 255;

  private static readonly RULES: Record<DocumentType, TypeRules> = {
    REQUEST_PDF: { extensions: ['pdf'], admitted: 'Formato admitido: PDF.', single: true },
    DRAWING: { extensions: ['pdf', 'dwg', 'dxf'], admitted: 'Formatos admitidos: PDF, DWG o DXF.', single: false },
    PATTERN_PHOTO: {
      extensions: ['jpg', 'jpeg', 'png'],
      admitted: 'Formatos admitidos: JPG, JPEG o PNG.',
      single: false,
    },
    MODEL_3D: {
      extensions: ['step', 'stp', 'iges', 'igs', 'sldprt', 'stl', 'obj'],
      admitted: 'Formatos admitidos: STEP, STP, SLDPRT, IGES, IGS, STL u OBJ.',
      single: false,
    },
  };

  /** Valida el archivo y devuelve su extensión en minúsculas. */
  static validate(candidate: DocumentCandidate): { extension: string } {
    const { type, fileName, sizeBytes } = candidate;
    const rules = DocumentPolicy.RULES[type];
    const extension = DocumentPolicy.extensionOf(fileName);
    const details: ErrorDetail[] = [];

    if (!fileName.trim() || fileName.length > DocumentPolicy.MAX_FILE_NAME_LENGTH) {
      details.push({ field: 'fileName', message: 'Valor inválido' });
    } else if (!rules.extensions.includes(extension)) {
      details.push({
        field: 'fileName',
        message: `El archivo «${fileName}» no tiene un formato permitido. ${rules.admitted}`,
      });
    }

    if (!Number.isInteger(sizeBytes) || sizeBytes <= 0) {
      details.push({ field: 'sizeBytes', message: 'Valor inválido' });
    } else if (sizeBytes > DocumentPolicy.MAX_SIZE_BYTES) {
      details.push({
        field: 'sizeBytes',
        message: `«${fileName}» supera el tamaño máximo permitido: 50 MB por archivo.`,
      });
    }

    if (details.length > 0) {
      throw new InvalidDocument(details);
    }
    return { extension };
  }

  /** `true` si la solicitud admite un solo archivo de este grupo. */
  static isSingle(type: DocumentType): boolean {
    return DocumentPolicy.RULES[type].single;
  }

  /** El error de pedir un segundo archivo de un grupo que admite uno. */
  static occupiedSlot(): InvalidDocument {
    return new InvalidDocument([{ field: 'type', message: 'Se admite un solo PDF de la solicitud.' }]);
  }

  private static extensionOf(fileName: string): string {
    const dot = fileName.lastIndexOf('.');
    return dot === -1 ? '' : fileName.slice(dot + 1).toLowerCase();
  }
}
