import { Body, Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import type { AuthenticatedUser } from '../../../../../shared/domain/authenticated-user';
import { CurrentUser, RequirePermissions } from '../../../../../shared/http/auth/auth.decorators';
import { ParseIntegerPathPipe } from '../../../../../shared/http/parse-integer-path.pipe';
import { ParseUuidPathPipe } from '../../../../../shared/http/parse-uuid-path.pipe';
import { ConfirmDocumentUpload } from '../../../core/application/use-cases/quote-request/confirm-document-upload.use-case';
import { RequestDocumentUpload } from '../../../core/application/use-cases/quote-request/request-document-upload.use-case';
import { RequestDocumentUploadRequestDto } from '../dto/request-document-upload.request.dto';
import {
  DocumentUploadResponse,
  DocumentUploadResponseBody,
  RequestDocumentResponse,
  RequestDocumentResponseBody,
} from '../request-document.response';

const REQUEST_ID = new ParseIntegerPathPipe('requestId', 'El identificador de la solicitud no es válido.');
const FILE_ID = new ParseUuidPathPipe('fileId', 'El identificador del archivo no es válido.');

/** Documentación de una solicitud (contrato §3.15). Solo el ERP. */
@Controller('quotation-requests/:requestId/documents')
@RequirePermissions('quote-request:manage')
export class QuotationRequestDocumentsController {
  constructor(
    private readonly requestDocumentUpload: RequestDocumentUpload,
    private readonly confirmDocumentUpload: ConfirmDocumentUpload,
  ) {}

  @Post()
  async requestUpload(
    @Param('requestId', REQUEST_ID) requestId: number,
    @Body() body: RequestDocumentUploadRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DocumentUploadResponseBody> {
    const requested = await this.requestDocumentUpload.execute({ ...body, requestId, uploadedByUserId: user.userId });
    return DocumentUploadResponse.from(requested);
  }

  @Post(':fileId/confirm')
  @HttpCode(HttpStatus.OK)
  async confirm(
    @Param('requestId', REQUEST_ID) requestId: number,
    @Param('fileId', FILE_ID) fileId: string,
  ): Promise<RequestDocumentResponseBody> {
    return RequestDocumentResponse.from(await this.confirmDocumentUpload.execute({ requestId, documentId: fileId }));
  }
}
