import { Transform } from 'class-transformer';
import { Allow, IsInt, IsNotEmpty, IsOptional, IsString, Validate } from 'class-validator';
import { trim } from '../../../../../shared/http/trim.transform';
import { RequiredFieldMessage } from './required-field-message';
import { RequesterIdsConstraint } from './requester-ids.constraint';

const REQUEST_DATE = RequiredFieldMessage.of('Ingresá la fecha de solicitud');
const DESCRIPTION = RequiredFieldMessage.of('Describí el trabajo solicitado');
const ASSIGNEE = RequiredFieldMessage.of('Elegí el Encargado de Cotización al que se asigna');

/**
 * Cuerpo de POST /quotation-requests. Solo la forma y la presencia: largos,
 * fecha futura y cliente los valida el dominio.
 */
export class RegisterQuoteRequestRequestDto {
  /** Se valida junto con `managerId`. */
  @Allow()
  factoryId!: number | string;

  @Validate(RequesterIdsConstraint)
  managerId!: number | string;

  @IsString({ message: REQUEST_DATE })
  @IsNotEmpty({ message: REQUEST_DATE })
  requestDate!: string;

  @IsOptional()
  @IsString({ message: 'Valor inválido' })
  customerReference?: string | null;

  @Transform(trim)
  @IsString({ message: DESCRIPTION })
  @IsNotEmpty({ message: DESCRIPTION })
  description!: string;

  @IsInt({ message: ASSIGNEE })
  assigneeId!: number;
}
