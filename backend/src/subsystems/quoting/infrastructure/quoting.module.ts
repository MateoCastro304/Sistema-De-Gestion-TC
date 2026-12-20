import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClockPort } from '../../../shared/clock/clock.port';
import { SystemClock } from '../../../shared/clock/system-clock';
import { IdentityModule } from '../../identity/infrastructure/identity.module';
import { CustomersModule } from '../../customers/infrastructure/customers.module';
import { FilesModule } from '../../files/infrastructure/files.module';
import { SuppliersModule } from '../../supplier/infrastructure/suppliers.module';
import { TechnicalCatalogModule } from '../../technical-catalog/infrastructure/technical-catalog.module';
import { ApplyCommercialConditions } from '../core/application/use-cases/apply-commercial-conditions.use-case';
import { CreateQuotation } from '../core/application/use-cases/create-quotation.use-case';
import { DeleteQuotation } from '../core/application/use-cases/delete-quotation.use-case';
import { IssueQuotation } from '../core/application/use-cases/issue-quotation.use-case';
import { ModifyQuotationGeneralData } from '../core/application/use-cases/modify-quotation-general-data.use-case';
import { GetQuotationDetail } from '../core/application/use-cases/get-quotation-detail.use-case';
import { ListQuotationResponsibles } from '../core/application/use-cases/list-quotation-responsibles.use-case';
import { ListQuotations } from '../core/application/use-cases/list-quotations.use-case';
import { ModifyQuoteItem } from '../core/application/use-cases/modify-quote-item.use-case';
import { RegisterQuoteItem } from '../core/application/use-cases/register-quote-item.use-case';
import { RemoveQuoteItem } from '../core/application/use-cases/remove-quote-item.use-case';
import { SearchFactoryParts } from '../core/application/use-cases/search-factory-parts.use-case';
import { FindItemIdsByDescription } from '../core/application/use-cases/find-item-ids-by-description.use-case';
import { GetWorkOrderItemData } from '../core/application/use-cases/get-work-order-item-data.use-case';
import { GetWorkOrderItemSummaries } from '../core/application/use-cases/get-work-order-item-summaries.use-case';
import { WorkOrderItemReader } from '../core/domain/ports/work-order-item-reader.port';
import { PrismaWorkOrderItemReader } from './persistence/prisma/prisma-work-order-item.reader';
import { CatalogDirectory } from '../core/domain/ports/catalog-directory.port';
import { ItemDocuments } from '../core/domain/ports/item-documents.port';
import { PartDirectory } from '../core/domain/ports/part-directory.port';
import { RequesterDirectory } from '../core/domain/ports/requester-directory.port';
import { StaffDirectory } from '../core/domain/ports/staff-directory.port';
import { QuotationListReader } from '../core/domain/ports/quotation-list-reader.port';
import { QuotationHeaderReader } from '../core/domain/ports/quotation-header-reader.port';
import { QuotationRepository } from '../core/domain/ports/quotation.repository';
import { QuoteRequestRepository } from '../core/domain/ports/quote-request.repository';
import { CatalogDirectoryAdapter } from './acl/catalog-directory.adapter';
import { CustomersPartDirectoryAdapter } from './acl/customers-part-directory.adapter';
import { CustomersRequesterDirectoryAdapter } from './acl/customers-requester-directory.adapter';
import { IdentityStaffDirectoryAdapter } from './acl/identity-staff-directory.adapter';
import { FilesItemDocumentsAdapter } from './acl/files-item-documents.adapter';
import { CommercialConditionsController } from './http/controllers/commercial-conditions.controller';
import { FactoryPartsController } from './http/controllers/factory-parts.controller';
import { QuotationItemsController } from './http/controllers/quotation-items.controller';
import { QuotationResponsiblesController } from './http/controllers/quotation-responsibles.controller';
import { QuotationsController } from './http/controllers/quotations.controller';
import { PrismaQuotationHeaderReader } from './persistence/prisma/prisma-quotation-header.reader';
import { PrismaQuotationListReader } from './persistence/prisma/prisma-quotation-list.reader';
import { PrismaQuotationRepository } from './persistence/prisma/prisma-quotation.repository';
import { PrismaQuoteRequestRepository } from './persistence/prisma/prisma-quote-request.repository';
import { QuoteRequestAssembler } from '../core/application/quote-request-assembler';
import { ConfirmDocumentUpload } from '../core/application/use-cases/confirm-document-upload.use-case';
import { GetQuoteRequest } from '../core/application/use-cases/get-quote-request.use-case';
import { ListQuoteAssignees } from '../core/application/use-cases/list-quote-assignees.use-case';
import { ListQuoteRequests } from '../core/application/use-cases/list-quote-requests.use-case';
import { RegisterQuoteRequest } from '../core/application/use-cases/register-quote-request.use-case';
import { RequestDocumentUpload } from '../core/application/use-cases/request-document-upload.use-case';
import { AssigneeDirectory } from '../core/domain/ports/assignee-directory.port';
import { RequestDocuments } from '../core/domain/ports/request-documents.port';
import { FilesRequestDocumentsAdapter } from './acl/files-request-documents.adapter';
import { IdentityAssigneeDirectoryAdapter } from './acl/identity-assignee-directory.adapter';
import { QuotationAssigneesController } from './http/controllers/quotation-assignees.controller';
import { QuotationRequestDocumentsController } from './http/controllers/quotation-request-documents.controller';
import { QuotationRequestsController } from './http/controllers/quotation-requests.controller';

/**
 * Solicitudes de cotización (CU-13) y cotizaciones: su alta, lectura, listado, modificación, baja y emisión (CU-14),
 * sus ítems, sus condiciones comerciales y la búsqueda de las piezas de la fábrica (CU-14.1). Lo que necesita de otros
 * subsistemas pasa por sus puertos, con un adaptador en `acl/` sobre los casos de uso que ellos exportan.
 */
@Module({
  imports: [CustomersModule, FilesModule, IdentityModule, SuppliersModule, TechnicalCatalogModule],
  controllers: [
    QuotationRequestsController,
    QuotationRequestDocumentsController,
    QuotationAssigneesController,
    QuotationsController,
    QuotationResponsiblesController,
    QuotationItemsController,
    CommercialConditionsController,
    FactoryPartsController,
  ],
  providers: [
    RegisterQuoteRequest,
    ListQuoteRequests,
    GetQuoteRequest,
    ListQuoteAssignees,
    RequestDocumentUpload,
    ConfirmDocumentUpload,
    QuoteRequestAssembler,
    ApplyCommercialConditions,
    CreateQuotation,
    DeleteQuotation,
    GetQuotationDetail,
    IssueQuotation,
    ListQuotationResponsibles,
    ListQuotations,
    ModifyQuotationGeneralData,
    ModifyQuoteItem,
    RegisterQuoteItem,
    RemoveQuoteItem,
    SearchFactoryParts,
    FindItemIdsByDescription,
    GetWorkOrderItemSummaries,
    GetWorkOrderItemData,
    { provide: WorkOrderItemReader, useClass: PrismaWorkOrderItemReader },
    { provide: QuotationRepository, useClass: PrismaQuotationRepository },
    { provide: QuoteRequestRepository, useClass: PrismaQuoteRequestRepository },
    { provide: QuotationListReader, useClass: PrismaQuotationListReader },
    { provide: QuotationHeaderReader, useClass: PrismaQuotationHeaderReader },
    { provide: PartDirectory, useClass: CustomersPartDirectoryAdapter },
    { provide: CatalogDirectory, useClass: CatalogDirectoryAdapter },
    { provide: ItemDocuments, useClass: FilesItemDocumentsAdapter },
    { provide: RequestDocuments, useClass: FilesRequestDocumentsAdapter },
    { provide: RequesterDirectory, useClass: CustomersRequesterDirectoryAdapter },
    { provide: AssigneeDirectory, useClass: IdentityAssigneeDirectoryAdapter },
    { provide: StaffDirectory, useClass: IdentityStaffDirectoryAdapter },
    {
      provide: ClockPort,
      useFactory: (config: ConfigService) => new SystemClock(config.get<string>('APP_TIMEZONE') || undefined),
      inject: [ConfigService],
    },
  ],
  // Lo que leen de `quoting` las órdenes de trabajo (CU-19).
  exports: [FindItemIdsByDescription, GetWorkOrderItemSummaries, GetWorkOrderItemData],
})
export class QuotingModule {}
