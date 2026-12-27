import { Body, Controller, Param, Put, UseFilters } from '@nestjs/common';
import { RequirePermissions } from '../../../../../shared/http/auth/auth.decorators';
import { ParseIntegerPathPipe } from '../../../../../shared/http/parse-integer-path.pipe';
import { ApplyCommercialConditions } from '../../../core/application/use-cases/quote/apply-commercial-conditions.use-case';
import { GetQuotationDetail } from '../../../core/application/use-cases/quote/get-quotation-detail.use-case';
import { ApplyCommercialConditionsRequestDto } from '../dto/apply-commercial-conditions.request.dto';
import { QuotingDomainErrorFilter } from '../filters/quoting-domain-error.filter';
import { QuotationResponse } from '../mappers/quotation.response';

/** Condiciones comerciales de una cotización (contrato §3.14). Rol requerido: EC. */
@Controller('quotations/:quotationId/commercial-conditions')
@RequirePermissions('quote:manage')
@UseFilters(QuotingDomainErrorFilter)
export class CommercialConditionsController {
  constructor(
    private readonly applyCommercialConditions: ApplyCommercialConditions,
    private readonly getQuotationDetail: GetQuotationDetail,
  ) {}

  @Put()
  async apply(
    @Param('quotationId', new ParseIntegerPathPipe('quotationId', 'El identificador de la cotización no es válido.'))
    quotationId: number,
    @Body() body: ApplyCommercialConditionsRequestDto,
  ) {
    const { paymentTerms, generalDiscount, itemDiscounts, downPaymentPercentage } = body;
    await this.applyCommercialConditions.execute({
      quotationId,
      conditions: {
        paymentTerms,
        generalDiscount: generalDiscount && {
          percentage: generalDiscount.percentage,
          reason: generalDiscount.reason,
        },
        itemDiscounts: itemDiscounts?.map(({ itemId, percentage, reason }) => ({ itemId, percentage, reason })),
        downPaymentPercentage,
      },
    });
    return QuotationResponse.from(await this.getQuotationDetail.execute(quotationId), true);
  }
}
