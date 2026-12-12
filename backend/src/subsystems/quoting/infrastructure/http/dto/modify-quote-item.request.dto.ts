import { Type } from 'class-transformer';
import { IsEmpty, IsObject, ValidateIf, ValidateNested } from 'class-validator';
import { ItemRules } from '../../../core/domain/item-rules';
import { SatisfiesRule } from './item-rule.decorator';
import { MaterialChangesDto } from './quote-item-components.dto';
import { QuoteItemBodyDto } from './quote-item-body.dto';

const NOT_MODIFIABLE = 'El tipo de ítem y la pieza no se modifican';

/** Cuerpo de `PATCH /quotations/{quotationId}/items/{itemId}` (contrato §3.13). Solo cambia lo que llega. */
export class ModifyQuoteItemRequestDto extends QuoteItemBodyDto {
  @IsEmpty({ message: NOT_MODIFIABLE })
  type?: unknown;

  @IsEmpty({ message: NOT_MODIFIABLE })
  part?: unknown;

  @ValidateIf((body: ModifyQuoteItemRequestDto) => body.description !== undefined)
  @SatisfiesRule((v) => ItemRules.description(v))
  description?: unknown;

  @ValidateIf((body: ModifyQuoteItemRequestDto) => body.quantity !== undefined)
  @SatisfiesRule((v) => ItemRules.quantity(v))
  quantity?: unknown;

  @ValidateIf((body: ModifyQuoteItemRequestDto) => body.deliveryDays !== undefined)
  @SatisfiesRule((v) => ItemRules.deliveryDays(v))
  deliveryDays?: unknown;

  /** El ítem siempre tiene material: no admite `null`. */
  @ValidateIf((body: ModifyQuoteItemRequestDto) => body.material !== undefined)
  @IsObject({ message: 'El material no se puede quitar: modificá sus datos.' })
  @ValidateNested()
  @Type(() => MaterialChangesDto)
  material?: MaterialChangesDto;
}
