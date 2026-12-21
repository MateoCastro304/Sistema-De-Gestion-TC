import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { MAX_PAGE_LIMIT } from '../../../../../shared/domain/pagination';
import { WorkOrderStatus } from '../../../core/domain/value-objects/work-order-status.vo';

const STATUSES = WorkOrderStatus.allCodes();
const ORDERS = ['asc', 'desc'];

/** Parámetros de consulta de `GET /work-orders` (contrato §3.17). Los valores por defecto del contrato viven acá. */
export class ListWorkOrdersRequestDto {
  @Type(() => Number)
  @IsInt({ message: 'La página tiene que ser un número entero.' })
  @Min(1, { message: 'La página tiene que ser mayor o igual a 1.' })
  page: number = 1;

  @Type(() => Number)
  @IsInt({ message: 'El límite tiene que ser un número entero.' })
  @Min(1, { message: `El límite tiene que estar entre 1 y ${MAX_PAGE_LIMIT}.` })
  @Max(MAX_PAGE_LIMIT, { message: `El límite tiene que estar entre 1 y ${MAX_PAGE_LIMIT}.` })
  limit: number = 20;

  @IsOptional()
  @IsIn(STATUSES, { message: `El estado tiene que ser uno de: ${STATUSES.join(', ')}.` })
  status?: (typeof STATUSES)[number];

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean({ message: 'Demorada tiene que ser true o false.' })
  delayed?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(120, { message: 'La descripción tiene como máximo 120 caracteres.' })
  search?: string;

  @IsOptional()
  @IsIn(ORDERS, { message: 'El orden tiene que ser asc o desc.' })
  order?: 'asc' | 'desc';
}
