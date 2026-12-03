import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { trim } from '../../../../../shared/http/trim.transform';

/** Body de PATCH /users/{userId}/deactivate (CU-08). */
export class DeactivateUserRequestDto {
  @MaxLength(200, { message: 'El motivo no puede superar los 200 caracteres' })
  @MinLength(1, { message: 'Indicá el motivo de la baja' })
  @Transform(trim)
  @IsString({ message: 'Indicá el motivo de la baja' })
  reason!: string;
}
