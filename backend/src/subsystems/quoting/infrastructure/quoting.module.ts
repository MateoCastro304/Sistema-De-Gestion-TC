import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClockPort } from '../../../shared/clock/clock.port';
import { SystemClock } from '../../../shared/clock/system-clock';
import { CustomersModule } from '../../customers/infrastructure/customers.module';
import { FilesModule } from '../../files/infrastructure/files.module';
import { IdentityModule } from '../../identity/infrastructure/identity.module';
import { QuoteRequestAssembler } from '../core/application/quote-request-assembler';
import { ConfirmDocumentUpload } from '../core/application/use-cases/confirm-document-upload.use-case';
import { GetQuoteRequest } from '../core/application/use-cases/get-quote-request.use-case';
import { ListQuoteAssignees } from '../core/application/use-cases/list-quote-assignees.use-case';
import { ListQuoteRequests } from '../core/application/use-cases/list-quote-requests.use-case';
import { RegisterQuoteRequest } from '../core/application/use-cases/register-quote-request.use-case';
import { RequestDocumentUpload } from '../core/application/use-cases/request-document-upload.use-case';
import { AssigneeDirectory } from '../core/domain/ports/assignee-directory.port';
import { QuoteRequestRepository } from '../core/domain/ports/quote-request.repository';
import { RequestDocuments } from '../core/domain/ports/request-documents.port';
import { RequesterDirectory } from '../core/domain/ports/requester-directory.port';
import { CustomersRequesterDirectoryAdapter } from './acl/customers-requester-directory.adapter';
import { FilesRequestDocumentsAdapter } from './acl/files-request-documents.adapter';
import { IdentityAssigneeDirectoryAdapter } from './acl/identity-assignee-directory.adapter';
import { QuotationAssigneesController } from './http/controllers/quotation-assignees.controller';
import { QuotationRequestDocumentsController } from './http/controllers/quotation-request-documents.controller';
import { QuotationRequestsController } from './http/controllers/quotation-requests.controller';
import { PrismaQuoteRequestRepository } from './persistence/prisma/prisma-quote-request.repository';

/**
 * Solicitudes de cotización. Lo que necesita de otros subsistemas pasa por sus
 * puertos, con un adaptador en `acl/` sobre los casos de uso que ellos exportan.
 */
@Module({
  imports: [CustomersModule, IdentityModule, FilesModule],
  controllers: [QuotationRequestsController, QuotationRequestDocumentsController, QuotationAssigneesController],
  providers: [
    RegisterQuoteRequest,
    ListQuoteRequests,
    GetQuoteRequest,
    ListQuoteAssignees,
    RequestDocumentUpload,
    ConfirmDocumentUpload,
    QuoteRequestAssembler,
    { provide: QuoteRequestRepository, useClass: PrismaQuoteRequestRepository },
    { provide: RequesterDirectory, useClass: CustomersRequesterDirectoryAdapter },
    { provide: AssigneeDirectory, useClass: IdentityAssigneeDirectoryAdapter },
    { provide: RequestDocuments, useClass: FilesRequestDocumentsAdapter },
    {
      provide: ClockPort,
      useFactory: (config: ConfigService) => new SystemClock(config.get<string>('APP_TIMEZONE') || undefined),
      inject: [ConfigService],
    },
  ],
})
export class QuotingModule {}
