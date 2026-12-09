import { Type } from 'class-transformer';
import { IsArray, IsObject, IsOptional, ValidateNested } from 'class-validator';
import { CommercialConditions } from '../../../core/domain/value-objects/commercial-conditions.vo';
import { SatisfiesRule } from './item-rule.decorator';

const DISCOUNT_OBJECT = 'El descuento tiene que ser un objeto, o null para no aplicarlo.';
const ITEM_DISCOUNTS_LIST = 'Los descuentos por ítem tienen que ser una lista.';

export class DiscountDto {
  @SatisfiesRule((v) => CommercialConditions.percentage('percentage', v))
  percentage!: number;

  @SatisfiesRule((v) => CommercialConditions.reason('reason', v))
  reason!: string;
}

export class ItemDiscountDto extends DiscountDto {
  @SatisfiesRule((v) => CommercialConditions.itemId('itemId', v))
  itemId!: number;
}

/**
 * Cuerpo de `PUT /quotations/{quotationId}/commercial-conditions` (contrato §3.14). Usa las reglas del dominio, así
 * todos los errores del cuerpo se informan juntos y antes de buscar la cotización.
 */
export class ApplyCommercialConditionsRequestDto {
  @SatisfiesRule((v) => CommercialConditions.paymentTerms(v))
  paymentTerms!: string;

  @IsOptional()
  @IsObject({ message: DISCOUNT_OBJECT })
  @ValidateNested()
  @Type(() => DiscountDto)
  generalDiscount?: DiscountDto | null;

  @IsOptional()
  @IsArray({ message: ITEM_DISCOUNTS_LIST })
  @IsObject({ each: true, message: ITEM_DISCOUNTS_LIST })
  @ValidateNested({ each: true })
  @Type(() => ItemDiscountDto)
  itemDiscounts?: ItemDiscountDto[] | null;

  @IsOptional()
  @SatisfiesRule((v) => CommercialConditions.percentage('downPaymentPercentage', v))
  downPaymentPercentage?: number | null;
}
