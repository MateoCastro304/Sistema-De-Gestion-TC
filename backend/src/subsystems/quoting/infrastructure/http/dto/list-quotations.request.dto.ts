import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { MAX_PAGE_LIMIT } from '../../../../../shared/domain/pagination';

const STATUSES = ['DRAFT', 'QUOTED', 'EXPIRED', 'AWARDED', 'PARTIALLY_AWARDED'];
const DATE_MESSAGE = 'La fecha tiene que tener el formato AAAA-MM-DD.';

/** Parámetros de consulta de `GET /quotations` (contrato §3.12). Los valores por defecto del contrato viven acá. */
export class ListQuotationsRequestDto {
  @Type(() => Number)
  @IsInt({ message: 'La página tiene que ser un número entero.' })
  @Min(1, { message: 'La página tiene que ser mayor o igual a 1.' })
  page: number = 1;

  @Type(() => Number)
  @IsInt({ message: 'El límite tiene que ser un número entero.' })
  @Min(1, { message: `El límite tiene que estar entre 1 y ${MAX_PAGE_LIMIT}.` })
  @Max(MAX_PAGE_LIMIT, { message: `El límite tiene que estar entre 1 y ${MAX_PAGE_LIMIT}.` })
  limit: number = 20;

  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'La fábrica tiene que ser un número entero.' })
  factoryId?: number;

  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'El encargado tiene que ser un número entero.' })
  managerId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(60, { message: 'El número de plano o código interno tiene como máximo 60 caracteres.' })
  drawing?: string;

  @IsOptional()
  @IsIn(STATUSES, { message: `El estado tiene que ser uno de: ${STATUSES.join(', ')}.` })
  status?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'El responsable tiene que ser un número entero.' })
  responsibleId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120, { message: 'La descripción tiene como máximo 120 caracteres.' })
  search?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: DATE_MESSAGE })
  @IsISO8601({ strict: true }, { message: DATE_MESSAGE })
  requestDateFrom?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: DATE_MESSAGE })
  @IsISO8601({ strict: true }, { message: DATE_MESSAGE })
  requestDateTo?: string;
}
