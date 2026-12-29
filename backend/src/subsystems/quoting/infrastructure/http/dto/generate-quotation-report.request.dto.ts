import { IsIn, ValidateIf } from 'class-validator';
import { REPORT_COMPONENTS, REPORT_DISCOUNTS } from '../../../core/domain/value-objects/report-options.vo';
import type { ReportComponents, ReportDiscounts } from '../../../core/domain/value-objects/report-options.vo';

const INVALID_OPTION = 'Elegí una de las opciones';

/**
 * Cuerpo de `POST /quotations/{quotationId}/report`. Que `discounts` falte, y qué combinaciones valen, lo resuelve
 * `ReportOptions`.
 */
export class GenerateQuotationReportRequestDto {
  @ValidateIf((_body, value) => value !== undefined && value !== null)
  @IsIn(REPORT_COMPONENTS, { message: INVALID_OPTION })
  components?: ReportComponents;

  @ValidateIf((_body, value) => value !== undefined && value !== null)
  @IsIn(REPORT_DISCOUNTS, { message: INVALID_OPTION })
  discounts?: ReportDiscounts;
}
