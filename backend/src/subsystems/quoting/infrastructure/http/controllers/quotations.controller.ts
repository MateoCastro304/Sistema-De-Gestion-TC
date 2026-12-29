import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UseFilters } from '@nestjs/common';
import type { AuthenticatedUser } from '../../../../../shared/domain/authenticated-user';
import { CurrentUser, RequirePermissions } from '../../../../../shared/http/auth/auth.decorators';
import { ParseIntegerPathPipe } from '../../../../../shared/http/parse-integer-path.pipe';
import { CreateQuotation } from '../../../core/application/use-cases/quote/create-quotation.use-case';
import { DeleteQuotation } from '../../../core/application/use-cases/quote/delete-quotation.use-case';
import { ListQuotations } from '../../../core/application/use-cases/quote/list-quotations.use-case';
import { GetQuotationDetail } from '../../../core/application/use-cases/quote/get-quotation-detail.use-case';
import { IssueQuotation } from '../../../core/application/use-cases/quote/issue-quotation.use-case';
import { ModifyQuotationGeneralData } from '../../../core/application/use-cases/quote/modify-quotation-general-data.use-case';
import { GenerateQuotationReport } from '../../../core/application/use-cases/quote/generate-quotation-report.use-case';
import { GenerateQuotationReportRequestDto } from '../dto/generate-quotation-report.request.dto';
import { CreateQuotationRequestDto } from '../dto/create-quotation.request.dto';
import { ModifyQuotationRequestDto } from '../dto/modify-quotation.request.dto';
import { QuotingDomainErrorFilter } from '../filters/quoting-domain-error.filter';
import { ListQuotationsRequestDto } from '../dto/list-quotations.request.dto';
import { QuotationListResponse } from '../mappers/quotation-list.response';
import { QuotationResponse } from '../mappers/quotation.response';

const QUOTATION_ID = () => new ParseIntegerPathPipe('quotationId', 'El identificador de la cotización no es válido.');

/**
 * Cotizaciones (contrato §3.12). La lectura es de EC y ERP, y solo el EC ve los costos (D-65). Crear, modificar,
 * eliminar, emitir y generar el informe son del EC, y cualquier EC opera cualquier borrador (D-73).
 */
@Controller('quotations')
@UseFilters(QuotingDomainErrorFilter)
export class QuotationsController {
  constructor(
    private readonly createQuotation: CreateQuotation,
    private readonly modifyQuotationGeneralData: ModifyQuotationGeneralData,
    private readonly deleteQuotation: DeleteQuotation,
    private readonly issueQuotation: IssueQuotation,
    private readonly listQuotations: ListQuotations,
    private readonly getQuotationDetail: GetQuotationDetail,
    private readonly generateQuotationReport: GenerateQuotationReport,
  ) {}

  @Get()
  @RequirePermissions('quote:read')
  async list(@Query() query: ListQuotationsRequestDto) {
    return QuotationListResponse.from(await this.listQuotations.execute(query));
  }

  /** Los comandos devuelven solo el id de la cotización; el recurso completo sale de la consulta. */
  @Post()
  @RequirePermissions('quote:manage')
  async create(@Body() body: CreateQuotationRequestDto, @CurrentUser() user: AuthenticatedUser) {
    const { quotationId } = await this.createQuotation.execute({
      requestId: body.requestId,
      userId: user.userId,
      currency: body.currency,
      exchangeRate: body.exchangeRate,
      validityDays: body.validityDays,
      notes: body.notes,
    });
    return QuotationResponse.from(await this.getQuotationDetail.execute(quotationId), true);
  }

  @Get(':quotationId')
  @RequirePermissions('quote:read')
  async get(@Param('quotationId', QUOTATION_ID()) quotationId: number, @CurrentUser() user: AuthenticatedUser) {
    const detail = await this.getQuotationDetail.execute(quotationId);
    return QuotationResponse.from(detail, user.permissions.includes('quote:read-costs'));
  }

  @Patch(':quotationId')
  @RequirePermissions('quote:manage')
  async modify(@Param('quotationId', QUOTATION_ID()) quotationId: number, @Body() body: ModifyQuotationRequestDto) {
    await this.modifyQuotationGeneralData.execute({
      quotationId,
      exchangeRate: body.exchangeRate,
      validityDays: body.validityDays,
      notes: body.notes,
    });
    return QuotationResponse.from(await this.getQuotationDetail.execute(quotationId), true);
  }

  @Delete(':quotationId')
  @RequirePermissions('quote:manage')
  @HttpCode(204)
  async remove(
    @Param('quotationId', QUOTATION_ID()) quotationId: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    await this.deleteQuotation.execute({ quotationId, userId: user.userId });
  }

  @Post(':quotationId/issue')
  @RequirePermissions('quote:manage')
  @HttpCode(200)
  async issue(@Param('quotationId', QUOTATION_ID()) quotationId: number, @CurrentUser() user: AuthenticatedUser) {
    await this.issueQuotation.execute({ quotationId, userId: user.userId });
    return QuotationResponse.from(await this.getQuotationDetail.execute(quotationId), true);
  }

  @Post(':quotationId/report')
  @RequirePermissions('quote:manage')
  @HttpCode(200)
  report(
    @Param('quotationId', QUOTATION_ID()) quotationId: number,
    @Body() body: GenerateQuotationReportRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.generateQuotationReport.execute({
      quotationId,
      userId: user.userId,
      components: body.components,
      discounts: body.discounts,
    });
  }
}
