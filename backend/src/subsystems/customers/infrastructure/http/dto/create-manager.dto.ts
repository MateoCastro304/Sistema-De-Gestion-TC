import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { emptyToNull } from '../../../../../shared/http/empty-to-null.transform';

/** Solo la forma del cuerpo; el formato del email y del teléfono y el "al menos un contacto" los valida el dominio. */
export class CreateManagerDto {
  @IsString({ message: 'Ingresá el nombre del encargado' })
  @IsNotEmpty({ message: 'Ingresá el nombre del encargado' })
  firstName!: string;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString({ message: 'El apellido tiene que ser un texto' })
  lastName?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString({ message: 'El teléfono no es válido' })
  phone?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString({ message: 'El email no tiene un formato válido' })
  mail?: string | null;
}
