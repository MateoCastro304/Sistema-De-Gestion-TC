import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

/** Parámetros de consulta de `GET /factories/{factoryId}/parts` (contrato §3.13). */
export class SearchFactoryPartsRequestDto {
  @IsString({ message: 'Ingresá el número de plano.' })
  @IsNotEmpty({ message: 'Ingresá el número de plano.' })
  @MaxLength(60, { message: 'El número de plano tiene como máximo 60 caracteres.' })
  drawingNumber!: string;

  @IsOptional()
  @IsString({ message: 'La revisión tiene que ser un texto.' })
  @MaxLength(20, { message: 'La revisión tiene como máximo 20 caracteres.' })
  revision?: string;
}
