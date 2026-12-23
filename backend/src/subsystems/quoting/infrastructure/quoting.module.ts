import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClockPort } from '../../../shared/clock/clock.port';
import { SystemClock } from '../../../shared/clock/system-clock';
import { IdentityModule } from '../../identity/infrastructure/identity.module';
import { CustomersModule } from '../../customers/infrastructure/customers.module';
import { FilesModule } from '../../files/infrastructure/files.module';
import { SuppliersModule } from '../../supplier/infrastructure/suppliers.module';
import { TechnicalCatalogModule } from '../../technical-catalog/infrastructure/technical-catalog.module';
import { WorkOrdersModule } from '../../work-orders/infrastructure/work-orders.module';
import { ApplyCommercialConditions } from '../core/application/use-cases/apply-commercial-conditions.use-case';
import { ConfirmPurchaseOrderDocument } from '../core/application/use-cases/confirm-purchase-order-document.use-case';
import { CreateQuotation } from '../core/application/use-cases/create-quotation.use-case';
import { DeleteQuotation } from '../core/application/use-cases/delete-quotation.use-case';
import { ExpireOverdueQuotations } from '../core/application/use-cases/expire-overdue-quotations.use-case';
import { IssueQuotation } from '../core/application/use-cases/issue-quotation.use-case';
import { ModifyQuotationGeneralData } from '../core/application/use-cases/modify-quotation-general-data.use-case';
import { GetQuotationDetail } from '../core/application/use-cases/get-quotation-detail.use-case';
import { ListQuotationResponsibles } from '../core/application/use-cases/list-quotation-responsibles.use-case';
import { ListQuotations } from '../core/application/use-cases/list-quotations.use-case';
import { ModifyQuoteItem } from '../core/application/use-cases/modify-quote-item.use-case';
import { RegisterQuoteItem } from '../core/application/use-cases/register-quote-item.use-case';
import { RegisterPurchaseOrder } from '../core/application/use-cases/register-purchase-order.use-case';
import { RequestPurchaseOrderDocument } from '../core/application/use-cases/request-purchase-order-document.use-case';
import { RemoveQuoteItem } from '../core/application/use-cases/remove-quote-item.use-case';
import { SearchFactoryParts } from '../core/application/use-cases/search-factory-parts.use-case';
import { CatalogDirectory } from '../core/domain/ports/catalog-directory.port';
import { ItemDocuments } from '../core/domain/ports/item-documents.port';
import { PurchaseOrderDocuments } from '../core/domain/ports/purchase-order-documents.port';
import { PurchaseOrderRepository } from '../core/domain/ports/purchase-order.repository';
import { WorkOrderCreator } from '../core/domain/ports/work-order-creator.port';
import { ItemWorkOrders } from '../core/domain/ports/item-work-orders.port';
import { QuotationHistoryReader } from '../core/domain/ports/quotation-history-reader.port';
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
import { FilesPurchaseOrderDocumentsAdapter } from './acl/files-purchase-order-documents.adapter';
import { WorkOrdersItemWorkOrdersAdapter } from './acl/work-orders-item-work-orders.adapter';
import { WorkOrdersCreatorAdapter } from './acl/work-orders-creator.adapter';
import { CommercialConditionsController } from './http/controllers/commercial-conditions.controller';
import { FactoryPartsController } from './http/controllers/factory-parts.controller';
import { QuotationPurchaseOrderController } from './http/controllers/quotation-purchase-order.controller';
import { QuotationItemsController } from './http/controllers/quotation-items.controller';
import { QuotationResponsiblesController } from './http/controllers/quotation-responsibles.controller';
import { QuotationsController } from './http/controllers/quotations.controller';
import { PrismaQuotationHeaderReader } from './persistence/prisma/prisma-quotation-header.reader';
import { PrismaQuotationListReader } from './persistence/prisma/prisma-quotation-list.reader';
import { PrismaQuotationRepository } from './persistence/prisma/prisma-quotation.repository';
import { PrismaQuotationHistoryReader } from './persistence/prisma/prisma-quotation-history.reader';
import { PrismaPurchaseOrderRepository } from './persistence/prisma/prisma-purchase-order.repository';
import { PrismaQuoteRequestRepository } from './persistence/prisma/prisma-quote-request.repository';
import { PrismaRequestHistoryReader } from './persistence/prisma/prisma-request-history.reader';
import { PrismaRequestOffersReader } from './persistence/prisma/prisma-request-offers.reader';
import { QuoteRequestAssembler } from '../core/application/quote-request-assembler';
import { ConfirmDocumentUpload } from '../core/application/use-cases/confirm-document-upload.use-case';
import { GetQuoteRequest } from '../core/application/use-cases/get-quote-request.use-case';
import { ListQuoteAssignees } from '../core/application/use-cases/list-quote-assignees.use-case';
import { ListQuoteRequests } from '../core/application/use-cases/list-quote-requests.use-case';
import { RegisterQuoteRequest } from '../core/application/use-cases/register-quote-request.use-case';
import { RequestDocumentUpload } from '../core/application/use-cases/request-document-upload.use-case';
import { AssigneeDirectory } from '../core/domain/ports/assignee-directory.port';
import { RequestDocuments } from '../core/domain/ports/request-documents.port';
import { RequestHistoryReader } from '../core/domain/ports/request-history-reader.port';
import { RequestOffersReader } from '../core/domain/ports/request-offers-reader.port';
import { FilesRequestDocumentsAdapter } from './acl/files-request-documents.adapter';
import { IdentityAssigneeDirectoryAdapter } from './acl/identity-assignee-directory.adapter';
import { QuotationAssigneesController } from './http/controllers/quotation-assignees.controller';
import { QuotationRequestDocumentsController } from './http/controllers/quotation-request-documents.controller';
import { QuotationRequestsController } from './http/controllers/quotation-requests.controller';
import { ExpireOverdueQuotationsScheduler } from './scheduler/expire-overdue-quotations.scheduler';

/**
 * Solicitudes de cotización (CU-13) y cotizaciones: su alta, lectura, listado, modificación, baja y emisión (CU-14),
 * sus ítems, sus condiciones comerciales y la búsqueda de las piezas de la fábrica (CU-14.1). Lo que necesita de otros
 * subsistemas pasa por sus puertos, con un adaptador en `acl/` sobre los casos de uso que ellos exportan. Programa el
 * control diario de vencimiento de ofertas (CU-22) y registra la orden de compra que las adjudica (CU-23).
 */
@Module({
  imports: [CustomersModule, FilesModule, IdentityModule, SuppliersModule, TechnicalCatalogModule, WorkOrdersModule],
  controllers: [
    QuotationRequestsController,
    QuotationRequestDocumentsController,
    QuotationAssigneesController,
    QuotationsController,
    QuotationResponsiblesController,
    QuotationItemsController,
    QuotationPurchaseOrderController,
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
    ConfirmPurchaseOrderDocument,
    CreateQuotation,
    DeleteQuotation,
    ExpireOverdueQuotations,
    ExpireOverdueQuotationsScheduler,
    GetQuotationDetail,
    IssueQuotation,
    ListQuotationResponsibles,
    ListQuotations,
    ModifyQuotationGeneralData,
    ModifyQuoteItem,
    RegisterQuoteItem,
    RegisterPurchaseOrder,
    RemoveQuoteItem,
    RequestPurchaseOrderDocument,
    SearchFactoryParts,
    { provide: QuotationRepository, useClass: PrismaQuotationRepository },
    { provide: QuoteRequestRepository, useClass: PrismaQuoteRequestRepository },
    { provide: QuotationListReader, useClass: PrismaQuotationListReader },
    { provide: RequestOffersReader, useClass: PrismaRequestOffersReader },
    { provide: RequestHistoryReader, useClass: PrismaRequestHistoryReader },
    { provide: QuotationHeaderReader, useClass: PrismaQuotationHeaderReader },
    { provide: PurchaseOrderRepository, useClass: PrismaPurchaseOrderRepository },
    { provide: PurchaseOrderDocuments, useClass: FilesPurchaseOrderDocumentsAdapter },
    { provide: WorkOrderCreator, useClass: WorkOrdersCreatorAdapter },
    { provide: ItemWorkOrders, useClass: WorkOrdersItemWorkOrdersAdapter },
    { provide: QuotationHistoryReader, useClass: PrismaQuotationHistoryReader },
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
})
export class QuotingModule {}
