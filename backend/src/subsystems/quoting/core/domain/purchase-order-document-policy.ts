import type { ErrorDetail } from '../../../../shared/domain/errors/error-detail';
import { InvalidDocument } from './errors/invalid-document.error';

export type PurchaseOrderDocumentCandidate = {
  fileName: string;
  sizeBytes: number;
};

/** Qué archivos admite el documento de una orden de compra (contrato, §3.16; RNF07). */
export class PurchaseOrderDocumentPolicy {
  static readonly MAX_SIZE_BYTES = 52_428_800;
  /** Cuánto se conserva un documento confirmado que ninguna orden usa (D-109). */
  static readonly UNUSED_RETENTION_HOURS = 24;
  private static readonly MAX_FILE_NAME_LENGTH = 255;
  private static readonly EXTENSIONS: readonly string[] = ['pdf', 'xlsx', 'jpg', 'jpeg', 'png'];
  private static readonly MEGABYTE = 1_048_576;

  /** Valida el archivo y devuelve su extensión en minúsculas. Informa juntos los datos inválidos. */
  static validate(candidate: PurchaseOrderDocumentCandidate): { extension: string } {
    const { fileName, sizeBytes } = candidate;
    const extension = PurchaseOrderDocumentPolicy.extensionOf(fileName);
    const details: ErrorDetail[] = [];

    if (fileName.trim() === '') {
      details.push({ field: 'fileName', message: 'Ingresá el nombre del archivo' });
    } else if (fileName.length > PurchaseOrderDocumentPolicy.MAX_FILE_NAME_LENGTH) {
      details.push({ field: 'fileName', message: 'El nombre del archivo puede tener hasta 255 caracteres' });
    } else if (!PurchaseOrderDocumentPolicy.EXTENSIONS.includes(extension)) {
      details.push({
        field: 'fileName',
        message: `«${fileName}» no es un formato admitido: subí un PDF, XLSX, JPG o PNG.`,
      });
    }

    if (!Number.isInteger(sizeBytes) || sizeBytes <= 0) {
      details.push({ field: 'sizeBytes', message: 'Ingresá el tamaño del archivo' });
    } else if (sizeBytes > PurchaseOrderDocumentPolicy.MAX_SIZE_BYTES) {
      details.push({
        field: 'sizeBytes',
        message: `«${fileName}» pesa ${PurchaseOrderDocumentPolicy.megabytes(sizeBytes)} MB: el máximo es 50 MB.`,
      });
    }

    if (details.length > 0) {
      throw new InvalidDocument(details);
    }
    return { extension };
  }

  /** Un documento sin usar confirmado en este instante o antes ya cumplió su plazo. */
  static unusedUpTo(now: Date): Date {
    return new Date(now.getTime() - PurchaseOrderDocumentPolicy.UNUSED_RETENTION_HOURS * 3600 * 1000);
  }

  private static extensionOf(fileName: string): string {
    const dot = fileName.lastIndexOf('.');
    return dot === -1 ? '' : fileName.slice(dot + 1).toLowerCase();
  }

  /** Con un decimal y coma, como lo muestra el contrato: 62,4. */
  private static megabytes(sizeBytes: number): string {
    return (sizeBytes / PurchaseOrderDocumentPolicy.MEGABYTE).toFixed(1).replace('.', ',');
  }
}
