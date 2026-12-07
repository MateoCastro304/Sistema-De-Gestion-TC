import { Transform, Type } from 'class-transformer';
import { Allow, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { emptyToNull } from '../../../../../shared/http/empty-to-null.transform';

/**
 * Solo la forma del cuerpo (que esté y sea del tipo correcto). Las restricciones de contenido
 * (largos, formato del código y del CUIT, rubro activo) las valida el dominio.
 */
export class CreateFactoryDto {
  @IsString({ message: 'Ingresá el nombre de la fábrica' })
  @IsNotEmpty({ message: 'Ingresá el nombre de la fábrica' })
  legalName!: string;

  @IsString({ message: 'El código es obligatorio' })
  @IsNotEmpty({ message: 'El código es obligatorio' })
  code!: string;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString({ message: 'El formato debe ser XX-XXXXXXXX-X' })
  cuit?: string | null;

  @Type(() => Number)
  @IsInt({ message: 'Elegí el rubro' })
  categoryId!: number;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString({ message: 'La dirección tiene que ser un texto' })
  address?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString({ message: 'La condición de pago tiene que ser un texto' })
  paymentTerms?: string | null;

  // El cliente puede reenviar el recurso completo: estos campos los calcula el servidor y se ignoran (§3.9).
  @Allow()
  id?: unknown;

  @Allow()
  active?: unknown;

  @Allow()
  activeManagerCount?: unknown;
}
