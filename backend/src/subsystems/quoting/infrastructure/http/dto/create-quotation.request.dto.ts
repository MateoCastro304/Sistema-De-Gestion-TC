import { IsInt, ValidateIf } from 'class-validator';
import { Quotation } from '../../../core/domain/entities/quotation.entity';
import type { QuotationCurrency } from '../../../core/domain/entities/quotation.entity';
import { GeneralDataRules } from '../../../core/domain/value-objects/quotation-general-data.vo';
import { SatisfiesRule } from './item-rule.decorator';

/** Cuerpo de `POST /quotations` (contrato §3.12). */
export class CreateQuotationRequestDto {
  @IsInt({ message: 'Indicá la solicitud a cotizar con un número entero válido.' })
  requestId!: number;

  @SatisfiesRule((v) => Quotation.assertCurrency(v))
  currency!: QuotationCurrency;

  @SatisfiesRule((v) => GeneralDataRules.exchangeRate(v))
  exchangeRate!: number;

  @SatisfiesRule((v) => GeneralDataRules.validityDays(v))
  validityDays!: number;

  @ValidateIf((body: CreateQuotationRequestDto) => body.notes !== undefined && body.notes !== null)
  @SatisfiesRule((v) => GeneralDataRules.notes(v))
  notes?: string | null;
}
