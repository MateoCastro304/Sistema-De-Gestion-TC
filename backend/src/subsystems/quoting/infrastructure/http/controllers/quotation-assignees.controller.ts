import { Controller, Get } from '@nestjs/common';
import { RequirePermissions } from '../../../../../shared/http/auth/auth.decorators';
import { ListQuoteAssignees } from '../../../core/application/use-cases/quote-request/list-quote-assignees.use-case';
import { QuoteAssigneeListResponse, QuoteAssigneeListResponseBody } from '../quote-assignee.response';

/** A quién se le puede asignar una solicitud (contrato §3.11). */
@Controller('quotation-assignees')
@RequirePermissions('quote-request:read')
export class QuotationAssigneesController {
  constructor(private readonly listQuoteAssignees: ListQuoteAssignees) {}

  @Get()
  async list(): Promise<QuoteAssigneeListResponseBody> {
    return QuoteAssigneeListResponse.from(await this.listQuoteAssignees.execute());
  }
}
