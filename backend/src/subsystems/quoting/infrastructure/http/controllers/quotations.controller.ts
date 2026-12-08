import { Controller, Get, Param, Query, UseFilters } from '@nestjs/common';
import type { AuthenticatedUser } from '../../../../../shared/domain/authenticated-user';
import { CurrentUser, RequirePermissions } from '../../../../../shared/http/auth/auth.decorators';
import { ParseIntegerPathPipe } from '../../../../../shared/http/parse-integer-path.pipe';
import { ListQuotations } from '../../../core/application/use-cases/list-quotations.use-case';
import { GetQuotationDetail } from '../../../core/application/use-cases/get-quotation-detail.use-case';
import { QuotingDomainErrorFilter } from '../filters/quoting-domain-error.filter';
import { ListQuotationsRequestDto } from '../dto/list-quotations.request.dto';
import { QuotationListResponse } from '../mappers/quotation-list.response';
import { QuotationResponse } from '../mappers/quotation.response';

/** Cotizaciones (contrato §3.12). Roles: EC y ERP; solo el EC ve los costos (D-65). */
@Controller('quotations')
@UseFilters(QuotingDomainErrorFilter)
export class QuotationsController {
  constructor(
    private readonly listQuotations: ListQuotations,
    private readonly getQuotationDetail: GetQuotationDetail,
  ) {}

  @Get()
  @RequirePermissions('quote:read')
  async list(@Query() query: ListQuotationsRequestDto) {
    return QuotationListResponse.from(await this.listQuotations.execute(query));
  }

  @Get(':quotationId')
  @RequirePermissions('quote:read')
  async get(
    @Param('quotationId', new ParseIntegerPathPipe('quotationId', 'El identificador de la cotización no es válido.'))
    quotationId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const detail = await this.getQuotationDetail.execute(quotationId);
    return QuotationResponse.from(detail, user.permissions.includes('quote:read-costs'));
  }
}
