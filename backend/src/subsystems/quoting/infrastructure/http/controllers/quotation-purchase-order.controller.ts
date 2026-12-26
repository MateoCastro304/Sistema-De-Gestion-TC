import { Body, Controller, HttpCode, HttpStatus, Param, Post, UseFilters } from '@nestjs/common';
import type { AuthenticatedUser } from '../../../../../shared/domain/authenticated-user';
import { CurrentUser, RequirePermissions } from '../../../../../shared/http/auth/auth.decorators';
import { ParseIntegerPathPipe } from '../../../../../shared/http/parse-integer-path.pipe';
import { ParseUuidPathPipe } from '../../../../../shared/http/parse-uuid-path.pipe';
import { ConfirmPurchaseOrderDocument } from '../../../core/application/use-cases/quote/confirm-purchase-order-document.use-case';
import { GetQuotationDetail } from '../../../core/application/use-cases/quote/get-quotation-detail.use-case';
import { RegisterPurchaseOrder } from '../../../core/application/use-cases/quote/register-purchase-order.use-case';
import { RequestPurchaseOrderDocument } from '../../../core/application/use-cases/quote/request-purchase-order-document.use-case';
import { PurchaseOrderDocumentUploadRequestDto } from '../dto/purchase-order-document-upload.request.dto';
import { RegisterPurchaseOrderRequestDto } from '../dto/register-purchase-order.request.dto';
import { QuotingDomainErrorFilter } from '../filters/quoting-domain-error.filter';
import { QuotationResponse } from '../mappers/quotation.response';
import {
  PurchaseOrderDocumentResponse,
  PurchaseOrderDocumentResponseBody,
  PurchaseOrderDocumentUploadResponse,
  PurchaseOrderDocumentUploadResponseBody,
} from '../purchase-order-document.response';

const QUOTATION_ID = () => new ParseIntegerPathPipe('quotationId', 'El identificador de la cotización no es válido.');
const FILE_ID = () => new ParseUuidPathPipe('fileId', 'El identificador del archivo no es válido.');

/**
 * Orden de compra de una cotización (contrato §3.16). Solo el ERP. Los comandos devuelven el recurso cotización, en la
 * versión del ERP: sin el desglose de costos (D-65).
 */
@Controller('quotations/:quotationId')
@UseFilters(QuotingDomainErrorFilter)
@RequirePermissions('purchase-order:manage')
export class QuotationPurchaseOrderController {
  constructor(
    private readonly requestPurchaseOrderDocument: RequestPurchaseOrderDocument,
    private readonly confirmPurchaseOrderDocument: ConfirmPurchaseOrderDocument,
    private readonly registerPurchaseOrder: RegisterPurchaseOrder,
    private readonly getQuotationDetail: GetQuotationDetail,
  ) {}

  @Post('purchase-order-documents')
  async requestDocumentUpload(
    @Param('quotationId', QUOTATION_ID()) quotationId: number,
    @Body() body: PurchaseOrderDocumentUploadRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PurchaseOrderDocumentUploadResponseBody> {
    const requested = await this.requestPurchaseOrderDocument.execute({
      quotationId,
      fileName: body.fileName,
      mimeType: body.mimeType,
      sizeBytes: body.sizeBytes,
      uploadedByUserId: user.userId,
    });
    return PurchaseOrderDocumentUploadResponse.from(requested);
  }

  @Post('purchase-order-documents/:fileId/confirm')
  @HttpCode(HttpStatus.OK)
  async confirmDocument(
    @Param('quotationId', QUOTATION_ID()) quotationId: number,
    @Param('fileId', FILE_ID()) fileId: string,
  ): Promise<PurchaseOrderDocumentResponseBody> {
    return PurchaseOrderDocumentResponse.from(
      await this.confirmPurchaseOrderDocument.execute({ quotationId, documentId: fileId }),
    );
  }

  @Post('purchase-order')
  async register(
    @Param('quotationId', QUOTATION_ID()) quotationId: number,
    @Body() body: RegisterPurchaseOrderRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.registerPurchaseOrder.execute({
      quotationId,
      userId: user.userId,
      order: {
        type: body.type,
        number: body.number ?? null,
        date: body.date ?? null,
        documentId: body.documentId ?? null,
        notes: body.notes ?? null,
      },
      items: body.items.map((item) => ({ itemId: item.itemId, agreedUnitPrice: item.agreedUnitPrice })),
    });
    return QuotationResponse.from(
      await this.getQuotationDetail.execute(quotationId),
      user.permissions.includes('quote:read-costs'),
    );
  }
}
