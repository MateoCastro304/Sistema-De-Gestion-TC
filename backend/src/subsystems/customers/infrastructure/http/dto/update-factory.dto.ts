import { Transform, Type } from 'class-transformer';
import { Equals, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { emptyToNull } from '../../../../../shared/http/empty-to-null.transform';

/** Cualquiera de los datos de la fábrica, salvo el código (RN01). Que llegue al menos uno lo valida el dominio. */
export class UpdateFactoryDto {
  @IsOptional()
  @IsString({ message: 'Ingresá el nombre de la fábrica' })
  @IsNotEmpty({ message: 'Ingresá el nombre de la fábrica' })
  legalName?: string;

  // El código no se modifica: si llega, el pedido se rechaza con este mensaje.
  @Equals(undefined, { message: 'El código no se puede modificar' })
  code?: undefined;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString({ message: 'El formato debe ser XX-XXXXXXXX-X' })
  cuit?: string | null;

  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'Elegí el rubro' })
  categoryId?: number;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString({ message: 'La dirección tiene que ser un texto' })
  address?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString({ message: 'La condición de pago tiene que ser un texto' })
  paymentTerms?: string | null;
}
