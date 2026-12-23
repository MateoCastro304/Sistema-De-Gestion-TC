import { IsInt, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { RequiredFieldMessage } from './required-field-message';

const REQUIRED = RequiredFieldMessage.of('Ingresá el dato');
/** Ancho de la columna `file.mime_type`. */
const MIME_TYPE_MAX_LENGTH = 100;

/**
 * Cuerpo de POST /quotations/{quotationId}/purchase-order-documents. El formato, el tamaño y el largo del nombre los
 * valida `PurchaseOrderDocumentPolicy`; el tipo no se envía: siempre es `PURCHASE_ORDER`.
 */
export class PurchaseOrderDocumentUploadRequestDto {
  @IsString({ message: REQUIRED })
  fileName: string;

  @IsString({ message: REQUIRED })
  @IsNotEmpty({ message: REQUIRED })
  @MaxLength(MIME_TYPE_MAX_LENGTH, { message: REQUIRED })
  mimeType: string;

  @IsInt({ message: REQUIRED })
  sizeBytes: number;
}
