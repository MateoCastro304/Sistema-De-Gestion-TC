import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import converterConfig from '../../../config/converter.config';
import { ClockPort } from '../../../shared/clock/clock.port';
import { SystemClock } from '../../../shared/clock/system-clock';
import { IdentityModule } from '../../identity/infrastructure/identity.module';
import { CustomersModule } from '../../customers/infrastructure/customers.module';
import { FilesModule } from '../../files/infrastructure/files.module';
import { SuppliersModule } from '../../supplier/infrastructure/suppliers.module';
import { TechnicalCatalogModule } from '../../technical-catalog/infrastructure/technical-catalog.module';
import { WorkOrderRegistryModule } from '../../work-orders/infrastructure/work-order-registry.module';
import { ApplyCommercialConditions } from '../core/application/use-cases/quote/apply-commercial-conditions.use-case';
import { ConfirmPurchaseOrderDocument } from '../core/application/use-cases/quote/confirm-purchase-order-document.use-case';
import { CreateQuotation } from '../core/application/use-cases/quote/create-quotation.use-case';
import { DeleteQuotation } from '../core/application/use-cases/quote/delete-quotation.use-case';
import { ExpireOverdueQuotations } from '../core/application/use-cases/quote/expire-overdue-quotations.use-case';
import { IssueQuotation } from '../core/application/use-cases/quote/issue-quotation.use-case';
import { ModifyQuotationGeneralData } from '../core/application/use-cases/quote/modify-quotation-general-data.use-case';
import { PurgeUnusedPurchaseOrderDocuments } from '../core/application/use-cases/quote/purge-unused-purchase-order-documents.use-case';
import { GetQuotationDetail } from '../core/application/use-cases/quote/get-quotation-detail.use-case';
import { ListQuotationResponsibles } from '../core/application/use-cases/quote/list-quotation-responsibles.use-case';
import { ListQuotations } from '../core/application/use-cases/quote/list-quotations.use-case';
import { RegisterPurchaseOrder } from '../core/application/use-cases/quote/register-purchase-order.use-case';
import { RequestPurchaseOrderDocument } from '../core/application/use-cases/quote/request-purchase-order-document.use-case';
import { GetPartQuotationHistory } from '../core/application/use-cases/quote-item/get-part-quotation-history.use-case';
import { ModifyQuoteItem } from '../core/application/use-cases/quote-item/modify-quote-item.use-case';
import { RegisterQuoteItem } from '../core/application/use-cases/quote-item/register-quote-item.use-case';
import { RemoveQuoteItem } from '../core/application/use-cases/quote-item/remove-quote-item.use-case';
import { SearchFactoryParts } from '../core/application/use-cases/quote-item/search-factory-parts.use-case';
import { FindItemIdsByDescription } from '../core/application/use-cases/quote-item/find-item-ids-by-description.use-case';
import { GetWorkOrderItemData } from '../core/application/use-cases/quote-item/get-work-order-item-data.use-case';
import { GetWorkOrderItemSummaries } from '../core/application/use-cases/quote-item/get-work-order-item-summaries.use-case';
import { WorkOrderItemReader } from '../core/domain/ports/work-order-item-reader.port';
import { PrismaWorkOrderItemReader } from './persistence/prisma/prisma-work-order-item.reader';
import { GenerateQuotationReport } from '../core/application/use-cases/quote/generate-quotation-report.use-case';
import { QuotationReportRenderer } from '../core/domain/ports/quotation-report-renderer.port';
import { QuoteDocumentRepository } from '../core/domain/ports/quote-document.repository';
import { ReportFiles } from '../core/domain/ports/report-files.port';
import { FilesReportFilesAdapter } from './acl/files-report-files.adapter';
import { HttpQuotationReportRendererAdapter } from './external/http-quotation-report-renderer.adapter';
import type { ReportConverterSettings } from './external/http-quotation-report-renderer.adapter';
import { PrismaQuoteDocumentRepository } from './persistence/prisma/prisma-quote-document.repository';
import { CatalogDirectory } from '../core/domain/ports/catalog-directory.port';
import { ItemDocuments } from '../core/domain/ports/item-documents.port';
import { ItemWorkOrders } from '../core/domain/ports/item-work-orders.port';
import { PartHistoryReader } from '../core/domain/ports/part-history-reader.port';
import { PurchaseOrderDocuments } from '../core/domain/ports/purchase-order-documents.port';
import { PurchaseOrderRepository } from '../core/domain/ports/purchase-order.repository';
import { WorkOrderCreator } from '../core/domain/ports/work-order-creator.port';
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
import { PrismaPartHistoryReader } from './persistence/prisma/prisma-part-history.reader';
import { PrismaQuotationHeaderReader } from './persistence/prisma/prisma-quotation-header.reader';
import { PrismaQuotationListReader } from './persistence/prisma/prisma-quotation-list.reader';
import { PrismaQuotationRepository } from './persistence/prisma/prisma-quotation.repository';
import { PrismaQuotationHistoryReader } from './persistence/prisma/prisma-quotation-history.reader';
import { PrismaPurchaseOrderRepository } from './persistence/prisma/prisma-purchase-order.repository';
import { PrismaQuoteRequestRepository } from './persistence/prisma/prisma-quote-request.repository';
import { PrismaRequestHistoryReader } from './persistence/prisma/prisma-request-history.reader';
import { PrismaRequestOffersReader } from './persistence/prisma/prisma-request-offers.reader';
import { QuoteRequestAssembler } from '../core/application/quote-request-assembler';
import { ConfirmDocumentUpload } from '../core/application/use-cases/quote-request/confirm-document-upload.use-case';
import { DismissQuoteRequest } from '../core/application/use-cases/quote-request/dismiss-quote-request.use-case';
import { GetQuoteRequest } from '../core/application/use-cases/quote-request/get-quote-request.use-case';
import { ListQuoteAssignees } from '../core/application/use-cases/quote-request/list-quote-assignees.use-case';
import { ListQuoteRequests } from '../core/application/use-cases/quote-request/list-quote-requests.use-case';
import { RegisterQuoteRequest } from '../core/application/use-cases/quote-request/register-quote-request.use-case';
import { RequestDocumentUpload } from '../core/application/use-cases/quote-request/request-document-upload.use-case';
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
import { PurgeUnusedPurchaseOrderDocumentsScheduler } from './scheduler/purge-unused-purchase-order-documents.scheduler';

/**
 * Solicitudes de cotización (CU-13) y cotizaciones: su alta, lectura, listado, modificación, baja y emisión (CU-14),
 * sus ítems, sus condiciones comerciales, la búsqueda de las piezas de la fábrica (CU-14.1) y el historial de
 * cotizaciones de una pieza (CU-16). Lo que necesita de otros subsistemas pasa por sus puertos, con un adaptador en
 * `acl/` sobre los casos de uso que ellos exportan. Programa el control diario de vencimiento de ofertas (CU-22) y
 * registra la orden de compra que las adjudica (CU-23) y genera el informe al cliente (CU-20). Cada hora elimina los
 * documentos de orden de compra que ninguna orden usó (D-109).
 */
@Module({
  imports: [
    ConfigModule.forFeature(converterConfig),
    CustomersModule,
    FilesModule,
    IdentityModule,
    SuppliersModule,
    TechnicalCatalogModule,
    WorkOrderRegistryModule,
  ],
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
    DismissQuoteRequest,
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
    GetPartQuotationHistory,
    GetQuotationDetail,
    GenerateQuotationReport,
    { provide: ReportFiles, useClass: FilesReportFilesAdapter },
    { provide: QuoteDocumentRepository, useClass: PrismaQuoteDocumentRepository },
    {
      provide: QuotationReportRenderer,
      useFactory: (settings: ReportConverterSettings) => new HttpQuotationReportRendererAdapter(settings, fetch),
      inject: [converterConfig.KEY],
    },
    IssueQuotation,
    ListQuotationResponsibles,
    ListQuotations,
    ModifyQuotationGeneralData,
    ModifyQuoteItem,
    PurgeUnusedPurchaseOrderDocuments,
    PurgeUnusedPurchaseOrderDocumentsScheduler,
    RegisterQuoteItem,
    RegisterPurchaseOrder,
    RemoveQuoteItem,
    RequestPurchaseOrderDocument,
    SearchFactoryParts,
    FindItemIdsByDescription,
    GetWorkOrderItemSummaries,
    GetWorkOrderItemData,
    { provide: WorkOrderItemReader, useClass: PrismaWorkOrderItemReader },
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
    { provide: PartHistoryReader, useClass: PrismaPartHistoryReader },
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
