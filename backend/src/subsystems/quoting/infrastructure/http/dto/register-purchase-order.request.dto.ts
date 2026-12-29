import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Matches,
  ValidateNested,
} from 'class-validator';
import { emptyToNull } from '../../../../../shared/http/empty-to-null.transform';
import type { PurchaseOrderType } from '../../../core/domain/value-objects/purchase-order.vo';

const PURCHASE_ORDER_TYPES: readonly PurchaseOrderType[] = ['FORMAL', 'INFORMAL'];
const TYPE_MESSAGE = 'Elegí si la orden de compra es formal o informal';
const TEXT_MESSAGE = 'Tiene que ser un texto';
const NUMBER_MAX_LENGTH = 60;
const NOTES_MAX_LENGTH = 1000;
const DATE_MESSAGE = 'La fecha es inválida: tiene que tener el formato AAAA-MM-DD';
const DOCUMENT_MESSAGE = 'El documento no se subió o no es de esta cotización: adjuntalo de nuevo';
const ITEMS_MESSAGE = 'Tiene que adjudicarse al menos un ítem';
const ITEM_ID_MESSAGE = 'El ítem no es de esta cotización';
const PRICE_MESSAGE = 'Tiene que ser un número mayor a 0 (hasta dos decimales)';

/** Un ítem adjudicado. Que el ítem sea de la cotización y que el precio sea válido lo resuelve el dominio. */
export class AwardedItemDto {
  @IsInt({ message: ITEM_ID_MESSAGE })
  itemId!: number;

  @IsNumber({ allowNaN: false, allowInfinity: false }, { message: PRICE_MESSAGE })
  agreedUnitPrice!: number;
}

/**
 * Cuerpo de `POST /quotations/{quotationId}/purchase-order` (contrato §3.16). Solo la forma: qué dato falta según el
 * tipo, el rango de la fecha y el ajuste de precios sin observaciones los informa el dominio, todos juntos.
 */
export class RegisterPurchaseOrderRequestDto {
  @IsIn(PURCHASE_ORDER_TYPES, { message: TYPE_MESSAGE })
  type!: PurchaseOrderType;

  @IsOptional()
  @Transform(emptyToNull)
  @IsString({ message: TEXT_MESSAGE })
  @MaxLength(NUMBER_MAX_LENGTH, { message: `Tiene que tener hasta ${NUMBER_MAX_LENGTH} caracteres` })
  number?: string | null;

  @IsOptional()
  @Transform(emptyToNull)
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: DATE_MESSAGE })
  date?: string | null;

  @IsOptional()
  @Transform(emptyToNull)
  @IsUUID(undefined, { message: DOCUMENT_MESSAGE })
  documentId?: string | null;

  @IsOptional()
  @Transform(emptyToNull)
  @IsString({ message: TEXT_MESSAGE })
  @MaxLength(NOTES_MAX_LENGTH, { message: `Tiene que tener hasta ${NOTES_MAX_LENGTH} caracteres` })
  notes?: string | null;

  @IsArray({ message: ITEMS_MESSAGE })
  @IsObject({ each: true, message: ITEMS_MESSAGE })
  @ValidateNested({ each: true })
  @Type(() => AwardedItemDto)
  items!: AwardedItemDto[];
}
