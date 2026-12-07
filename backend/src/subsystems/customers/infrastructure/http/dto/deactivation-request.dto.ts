import { Transform } from 'class-transformer';
import { IsOptional, IsString } from 'class-validator';
import { emptyToNull } from '../../../../../shared/http/empty-to-null.transform';

/** Cuerpo opcional de las bajas (`DELETE`): el motivo. El largo máximo lo valida el dominio. */
export class DeactivationRequestDto {
  @Transform(emptyToNull)
  @IsOptional()
  @IsString({ message: 'Hasta 255 caracteres' })
  reason?: string | null;
}
