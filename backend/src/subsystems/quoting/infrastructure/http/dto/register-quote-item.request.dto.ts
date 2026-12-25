import { ItemRules } from '../../../core/domain/item-rules';
import { SatisfiesRule } from './item-rule.decorator';
import { NewItemBodyDto } from './new-quote-item.dto';

/** Cuerpo de `POST /quotations/{quotationId}/items` (contrato §3.13). */
export class RegisterQuoteItemRequestDto extends NewItemBodyDto {
  @SatisfiesRule((v) => ItemRules.quantity(v))
  quantity!: unknown;

  @SatisfiesRule((v) => ItemRules.deliveryDays(v))
  deliveryDays!: unknown;
}
