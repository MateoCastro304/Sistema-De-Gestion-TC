import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trim } from '../../../../../shared/http/trim.transform';

const MISSING = 'Ingresá el motivo de la desestimación';

/** Cuerpo de POST /quotation-requests/{requestId}/dismissal. */
export class DismissQuoteRequestRequestDto {
  @Transform(trim)
  @MaxLength(500, { message: 'El motivo admite hasta 500 caracteres' })
  @IsString({ message: MISSING })
  @IsNotEmpty({ message: MISSING })
  reason!: string;
}
