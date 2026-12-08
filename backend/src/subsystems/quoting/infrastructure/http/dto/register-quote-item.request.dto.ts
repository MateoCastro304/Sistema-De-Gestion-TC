import { Equals, IsObject } from 'class-validator';
import { QuoteItemBodyDto } from './quote-item-body.dto';

/** Cuerpo de `POST /quotations/{quotationId}/items` (contrato §3.13). */
export class RegisterQuoteItemRequestDto extends QuoteItemBodyDto {
  @Equals('SINGLE_PART', { message: 'En este sprint solo se cotizan piezas individuales.' })
  type!: unknown;

  @IsObject({ message: 'Indicá la pieza del ítem.' })
  part!: Record<string, unknown>;
}
