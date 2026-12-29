import { Controller, Get, UseFilters } from '@nestjs/common';
import { RequirePermissions } from '../../../../../shared/http/auth/auth.decorators';
import { ListQuotationResponsibles } from '../../../core/application/use-cases/quote/list-quotation-responsibles.use-case';
import { QuotingDomainErrorFilter } from '../filters/quoting-domain-error.filter';

/** Los responsables de cotizaciones, para el filtro de la consulta (contrato §3.12, D-66). Roles: EC y ERP. */
@Controller('quotation-responsibles')
@UseFilters(QuotingDomainErrorFilter)
export class QuotationResponsiblesController {
  constructor(private readonly listQuotationResponsibles: ListQuotationResponsibles) {}

  @Get()
  @RequirePermissions('quote:read')
  async list() {
    return { items: await this.listQuotationResponsibles.execute() };
  }
}
