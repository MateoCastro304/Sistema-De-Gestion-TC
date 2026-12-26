import { ValidateIf } from 'class-validator';
import { ItemRules } from '../../../core/domain/item-rules';
import { SatisfiesRule } from './item-rule.decorator';
import { ItemChangesBodyDto } from './quote-item-changes.dto';

/** Cuerpo de `PATCH /quotations/{quotationId}/items/{itemId}` (contrato §3.13). Solo cambia lo que llega. */
export class ModifyQuoteItemRequestDto extends ItemChangesBodyDto {
  @ValidateIf((body: ModifyQuoteItemRequestDto) => body.quantity !== undefined)
  @SatisfiesRule((v) => ItemRules.quantity(v))
  quantity?: unknown;

  @ValidateIf((body: ModifyQuoteItemRequestDto) => body.deliveryDays !== undefined)
  @SatisfiesRule((v) => ItemRules.deliveryDays(v))
  deliveryDays?: unknown;
}
