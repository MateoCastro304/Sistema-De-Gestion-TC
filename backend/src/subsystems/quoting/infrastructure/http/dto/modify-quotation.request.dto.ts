import { IsEmpty, ValidateIf } from 'class-validator';
import { GeneralDataRules } from '../../../core/domain/value-objects/quotation-general-data.vo';
import { SatisfiesRule } from './item-rule.decorator';

/** Cuerpo de `PATCH /quotations/{quotationId}` (contrato §3.12). Solo cambia lo que llega; al menos un dato. */
export class ModifyQuotationRequestDto {
  @IsEmpty({ message: 'La moneda no se puede modificar' })
  currency?: unknown;

  @ValidateIf((body: ModifyQuotationRequestDto) => body.exchangeRate !== undefined)
  @SatisfiesRule((v) => GeneralDataRules.exchangeRate(v))
  exchangeRate?: number;

  @ValidateIf((body: ModifyQuotationRequestDto) => body.validityDays !== undefined)
  @SatisfiesRule((v) => GeneralDataRules.validityDays(v))
  validityDays?: number;

  /** `null` borra las notas. */
  @ValidateIf((body: ModifyQuotationRequestDto) => body.notes !== undefined && body.notes !== null)
  @SatisfiesRule((v) => GeneralDataRules.notes(v))
  notes?: string | null;
}
