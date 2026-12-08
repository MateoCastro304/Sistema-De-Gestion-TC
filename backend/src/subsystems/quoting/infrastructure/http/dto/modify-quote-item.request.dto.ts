import { IsEmpty } from 'class-validator';
import { QuoteItemBodyDto } from './quote-item-body.dto';

const NOT_MODIFIABLE = 'El tipo de ítem y la pieza no se modifican';

/** Cuerpo de `PATCH /quotations/{quotationId}/items/{itemId}` (contrato §3.13). Solo cambia lo que llega. */
export class ModifyQuoteItemRequestDto extends QuoteItemBodyDto {
  @IsEmpty({ message: NOT_MODIFIABLE })
  type?: unknown;

  @IsEmpty({ message: NOT_MODIFIABLE })
  part?: unknown;
}
