import { Body, Controller, Delete, HttpCode, Param, Patch, Post, UseFilters } from '@nestjs/common';
import type { AuthenticatedUser } from '../../../../../shared/domain/authenticated-user';
import { CurrentUser, RequirePermissions } from '../../../../../shared/http/auth/auth.decorators';
import { ParseIntegerPathPipe } from '../../../../../shared/http/parse-integer-path.pipe';
import { GetQuotationDetail } from '../../../core/application/use-cases/quote/get-quotation-detail.use-case';
import { ModifyQuoteItem } from '../../../core/application/use-cases/quote-item/modify-quote-item.use-case';
import { RegisterQuoteItem } from '../../../core/application/use-cases/quote-item/register-quote-item.use-case';
import { RemoveQuoteItem } from '../../../core/application/use-cases/quote-item/remove-quote-item.use-case';
import { ModifyQuoteItemRequestDto } from '../dto/modify-quote-item.request.dto';
import { RegisterQuoteItemRequestDto } from '../dto/register-quote-item.request.dto';
import { QuotingDomainErrorFilter } from '../filters/quoting-domain-error.filter';
import { QuoteItemRequestMapper } from '../mappers/quote-item-request.mapper';
import { QuotationResponse } from '../mappers/quotation.response';

const QUOTATION_ID = () => new ParseIntegerPathPipe('quotationId', 'El identificador de la cotización no es válido.');
const ITEM_ID = () => new ParseIntegerPathPipe('itemId', 'El identificador del ítem no es válido.');

/** Ítems de una cotización (contrato §3.13). Rol requerido: EC. */
@Controller('quotations/:quotationId/items')
@RequirePermissions('quote:manage')
@UseFilters(QuotingDomainErrorFilter)
export class QuotationItemsController {
  constructor(
    private readonly registerQuoteItem: RegisterQuoteItem,
    private readonly modifyQuoteItem: ModifyQuoteItem,
    private readonly removeQuoteItem: RemoveQuoteItem,
    private readonly getQuotationDetail: GetQuotationDetail,
  ) {}

  /** Los comandos devuelven solo el id de la cotización; el recurso completo (D-75) sale de la consulta. */
  @Post()
  async register(
    @Param('quotationId', QUOTATION_ID()) quotationId: number,
    @Body() body: RegisterQuoteItemRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.registerQuoteItem.execute(QuoteItemRequestMapper.toRegisterInput(body, quotationId, user.userId));
    return QuotationResponse.from(await this.getQuotationDetail.execute(quotationId), true);
  }

  @Patch(':itemId')
  async modify(
    @Param('quotationId', QUOTATION_ID()) quotationId: number,
    @Param('itemId', ITEM_ID()) itemId: number,
    @Body() body: ModifyQuoteItemRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.modifyQuoteItem.execute({
      ...QuoteItemRequestMapper.toModifyInput(body, quotationId, itemId),
      userId: user.userId,
    });
    return QuotationResponse.from(await this.getQuotationDetail.execute(quotationId), true);
  }

  @Delete(':itemId')
  @HttpCode(204)
  async remove(
    @Param('quotationId', QUOTATION_ID()) quotationId: number,
    @Param('itemId', ITEM_ID()) itemId: number,
  ): Promise<void> {
    await this.removeQuoteItem.execute({ quotationId, itemId });
  }
}
