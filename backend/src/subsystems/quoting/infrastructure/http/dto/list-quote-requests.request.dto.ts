import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { MAX_PAGE_LIMIT } from '../../../../../shared/domain/pagination';

const PAGE = { message: 'Debe ser un número entero mayor o igual a 1.' };
const LIMIT = { message: `Debe ser un número entero entre 1 y ${MAX_PAGE_LIMIT}.` };
/** Evita que un número de página enorme desborde el desplazamiento de la consulta. */
const MAX_PAGE = 2_147_483_647;

/** Consulta de GET /quotation-requests, con sus valores por defecto. */
export class ListQuoteRequestsRequestDto {
  @Type(() => Number)
  @IsInt(PAGE)
  @Min(1, PAGE)
  @Max(MAX_PAGE, PAGE)
  page: number = 1;

  @Type(() => Number)
  @IsInt(LIMIT)
  @Min(1, LIMIT)
  @Max(MAX_PAGE_LIMIT, LIMIT)
  limit: number = 20;

  @IsOptional()
  @IsString({ message: 'Valor inválido' })
  @MaxLength(120, { message: 'Valor inválido' })
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt(PAGE)
  @Min(1, PAGE)
  assigneeId?: number;
}
