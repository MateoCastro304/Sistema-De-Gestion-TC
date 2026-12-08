import { Type } from 'class-transformer';
import { Equals, IsObject, ValidateNested } from 'class-validator';
import { ItemRules } from '../../../core/domain/item-rules';
import { SatisfiesRule } from './item-rule.decorator';
import { MaterialDto } from './quote-item-components.dto';
import { QuoteItemBodyDto } from './quote-item-body.dto';
import { QuoteItemPartDto } from './quote-item-part.dto';

const MATERIAL_REQUIRED = 'El material es obligatorio: elegilo de la lista o registrá uno nuevo';

/** Cuerpo de `POST /quotations/{quotationId}/items` (contrato §3.13). */
export class RegisterQuoteItemRequestDto extends QuoteItemBodyDto {
  @Equals('SINGLE_PART', { message: 'En este sprint solo se cotizan piezas individuales.' })
  type!: unknown;

  @IsObject({ message: 'Indicá la pieza del ítem.' })
  @ValidateNested()
  @Type(() => QuoteItemPartDto)
  part!: QuoteItemPartDto;

  @SatisfiesRule((v) => ItemRules.description(v))
  description!: unknown;

  @SatisfiesRule((v) => ItemRules.quantity(v))
  quantity!: unknown;

  @SatisfiesRule((v) => ItemRules.deliveryDays(v))
  deliveryDays!: unknown;

  @IsObject({ message: MATERIAL_REQUIRED })
  @ValidateNested()
  @Type(() => MaterialDto)
  material!: MaterialDto;
}
