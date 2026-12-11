import { IsIn, IsInt, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import type { DocumentType } from '../../../core/domain/value-objects/document-type';
import { RequiredFieldMessage } from './required-field-message';

const REQUIRED = RequiredFieldMessage.of('Ingresá el dato');
const DOCUMENT_TYPES: readonly DocumentType[] = ['REQUEST_PDF', 'DRAWING', 'PATTERN_PHOTO', 'MODEL_3D'];
/** Ancho de la columna `file.mime_type`. */
const MIME_TYPE_MAX_LENGTH = 100;

/**
 * Cuerpo de POST /quotation-requests/{requestId}/documents. El formato y el
 * tamaño del archivo los valida `DocumentPolicy`.
 */
export class RequestDocumentUploadRequestDto {
  @IsIn(DOCUMENT_TYPES, { message: REQUIRED })
  type: DocumentType;

  @IsString({ message: REQUIRED })
  fileName: string;

  @IsString({ message: REQUIRED })
  @IsNotEmpty({ message: REQUIRED })
  @MaxLength(MIME_TYPE_MAX_LENGTH, { message: REQUIRED })
  mimeType: string;

  @IsInt({ message: REQUIRED })
  sizeBytes: number;
}
