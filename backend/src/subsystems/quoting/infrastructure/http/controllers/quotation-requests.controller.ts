import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import type { AuthenticatedUser } from '../../../../../shared/domain/authenticated-user';
import { CurrentUser, RequirePermissions } from '../../../../../shared/http/auth/auth.decorators';
import { ParseIntegerPathPipe } from '../../../../../shared/http/parse-integer-path.pipe';
import { GetQuoteRequest } from '../../../core/application/use-cases/quote-request/get-quote-request.use-case';
import { ListQuoteRequests } from '../../../core/application/use-cases/quote-request/list-quote-requests.use-case';
import { RegisterQuoteRequest } from '../../../core/application/use-cases/quote-request/register-quote-request.use-case';
import { ListQuoteRequestsRequestDto } from '../dto/list-quote-requests.request.dto';
import { RegisterQuoteRequestRequestDto } from '../dto/register-quote-request.request.dto';
import { QuoteRequestListResponse, QuoteRequestListResponseBody } from '../quote-request-list.response';
import { QuoteRequestDetailResponse, QuoteRequestDetailResponseBody } from '../quote-request-detail.response';
import { QuoteRequestResponse, QuoteRequestResponseBody } from '../quote-request.response';

/** Solicitudes de cotización (contrato §3.11). Registra el ERP; consultan el ERP y el EC. */
@Controller('quotation-requests')
export class QuotationRequestsController {
  constructor(
    private readonly registerQuoteRequest: RegisterQuoteRequest,
    private readonly listQuoteRequests: ListQuoteRequests,
    private readonly getQuoteRequest: GetQuoteRequest,
  ) {}

  @Post()
  @RequirePermissions('quote-request:manage')
  async register(
    @Body() body: RegisterQuoteRequestRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<QuoteRequestResponseBody> {
    const registered = await this.registerQuoteRequest.execute({
      ...body,
      factoryId: Number(body.factoryId),
      managerId: Number(body.managerId),
      createdByUserId: user.userId,
    });
    // Nace sin documentación: se sube después.
    return QuoteRequestResponse.from({ ...registered, documents: [] });
  }

  @Get()
  @RequirePermissions('quote-request:read')
  async list(@Query() query: ListQuoteRequestsRequestDto): Promise<QuoteRequestListResponseBody> {
    return QuoteRequestListResponse.from(await this.listQuoteRequests.execute(query));
  }

  @Get(':requestId')
  @RequirePermissions('quote-request:read')
  async get(
    @Param('requestId', new ParseIntegerPathPipe('requestId', 'El identificador de la solicitud no es válido.'))
    requestId: number,
  ): Promise<QuoteRequestDetailResponseBody> {
    return QuoteRequestDetailResponse.from(await this.getQuoteRequest.execute(requestId));
  }
}
