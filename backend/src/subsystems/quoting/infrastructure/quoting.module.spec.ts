import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CronExpression, ScheduleModule, SchedulerRegistry } from '@nestjs/schedule';
import { Test } from '@nestjs/testing';
import { PrismaClientProvider } from '../../../shared/infrastructure/prisma/prisma-client.provider';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { TransactionManagerPort } from '../../../shared/transaction/transaction-manager.port';
import { AssigneeDirectory } from '../core/domain/ports/assignee-directory.port';
import { QuoteRequestRepository } from '../core/domain/ports/quote-request.repository';
import { PurchaseOrderDocuments } from '../core/domain/ports/purchase-order-documents.port';
import { PurchaseOrderRepository } from '../core/domain/ports/purchase-order.repository';
import { WorkOrderCreator } from '../core/domain/ports/work-order-creator.port';
import { RequestDocuments } from '../core/domain/ports/request-documents.port';
import { RequestHistoryReader } from '../core/domain/ports/request-history-reader.port';
import { RequestOffersReader } from '../core/domain/ports/request-offers-reader.port';
import { RequesterDirectory } from '../core/domain/ports/requester-directory.port';
import { FindItemIdsByDescription } from '../core/application/use-cases/quote-item/find-item-ids-by-description.use-case';
import { GetWorkOrderItemData } from '../core/application/use-cases/quote-item/get-work-order-item-data.use-case';
import { WorkOrderItemReader } from '../core/domain/ports/work-order-item-reader.port';
import { PrismaWorkOrderItemReader } from './persistence/prisma/prisma-work-order-item.reader';
import { CustomersRequesterDirectoryAdapter } from './acl/customers-requester-directory.adapter';
import { FilesPurchaseOrderDocumentsAdapter } from './acl/files-purchase-order-documents.adapter';
import { FilesRequestDocumentsAdapter } from './acl/files-request-documents.adapter';
import { IdentityAssigneeDirectoryAdapter } from './acl/identity-assignee-directory.adapter';
import { WorkOrdersCreatorAdapter } from './acl/work-orders-creator.adapter';
import { QuotationPurchaseOrderController } from './http/controllers/quotation-purchase-order.controller';
import { PrismaPurchaseOrderRepository } from './persistence/prisma/prisma-purchase-order.repository';
import { QuotationRequestsController } from './http/controllers/quotation-requests.controller';
import { PrismaQuoteRequestRepository } from './persistence/prisma/prisma-quote-request.repository';
import { PrismaRequestHistoryReader } from './persistence/prisma/prisma-request-history.reader';
import { PrismaRequestOffersReader } from './persistence/prisma/prisma-request-offers.reader';
import { GenerateQuotationReport } from '../core/application/use-cases/quote/generate-quotation-report.use-case';
import { QuotationReportRenderer } from '../core/domain/ports/quotation-report-renderer.port';
import { HttpQuotationReportRendererAdapter } from './external/http-quotation-report-renderer.adapter';
import { QuotingModule } from './quoting.module';

/** En lugar de `PrismaModule`: componer el módulo no necesita una base. */
@Global()
@Module({
  providers: [
    { provide: PrismaService, useValue: {} },
    { provide: PrismaClientProvider, useValue: {} },
    { provide: TransactionManagerPort, useValue: {} },
  ],
  exports: [PrismaService, PrismaClientProvider, TransactionManagerPort],
})
class NoDatabaseModule {}

describe('QuotingModule', () => {
  it('resuelve sus controladores y enlaza cada puerto con su adaptador', async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, load: [() => ({ JWT_SECRET: 'solo-test' })] }),
        NoDatabaseModule,
        QuotingModule,
      ],
    }).compile();

    expect(module.get(QuotationRequestsController)).toBeDefined();
    expect(module.get(QuoteRequestRepository)).toBeInstanceOf(PrismaQuoteRequestRepository);
    expect(module.get(RequesterDirectory)).toBeInstanceOf(CustomersRequesterDirectoryAdapter);
    expect(module.get(AssigneeDirectory)).toBeInstanceOf(IdentityAssigneeDirectoryAdapter);
    expect(module.get(RequestDocuments)).toBeInstanceOf(FilesRequestDocumentsAdapter);
    expect(module.get(RequestOffersReader)).toBeInstanceOf(PrismaRequestOffersReader);
    expect(module.get(RequestHistoryReader)).toBeInstanceOf(PrismaRequestHistoryReader);
    expect(module.get(QuotationPurchaseOrderController)).toBeDefined();
    expect(module.get(PurchaseOrderRepository)).toBeInstanceOf(PrismaPurchaseOrderRepository);
    expect(module.get(PurchaseOrderDocuments)).toBeInstanceOf(FilesPurchaseOrderDocumentsAdapter);
    expect(module.get(WorkOrderCreator)).toBeInstanceOf(WorkOrdersCreatorAdapter);
    expect(module.get(WorkOrderItemReader)).toBeInstanceOf(PrismaWorkOrderItemReader);
    expect(module.get(FindItemIdsByDescription)).toBeDefined();
    expect(module.get(GetWorkOrderItemData)).toBeDefined();
    expect(module.get(GenerateQuotationReport)).toBeDefined();
    expect(module.get(QuotationReportRenderer)).toBeInstanceOf(HttpQuotationReportRendererAdapter);
    await module.close();
  });

  it('deja programado el vencimiento de ofertas todos los días a las 00:05 de Córdoba', async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, load: [() => ({ JWT_SECRET: 'solo-test' })] }),
        ScheduleModule.forRoot(),
        NoDatabaseModule,
        QuotingModule,
      ],
    }).compile();
    await module.init();

    const job = module.get(SchedulerRegistry).getCronJob('expire-overdue-quotations');

    expect(job.cronTime.source).toBe('5 0 * * *');
    expect(job.cronTime.timeZone).toBe('America/Argentina/Cordoba');
    await module.close();
  });

  it('deja programada cada hora la limpieza de documentos de orden de compra sin usar', async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, load: [() => ({ JWT_SECRET: 'solo-test' })] }),
        ScheduleModule.forRoot(),
        NoDatabaseModule,
        QuotingModule,
      ],
    }).compile();
    await module.init();

    const job = module.get(SchedulerRegistry).getCronJob('purge-unused-purchase-order-documents');

    expect(job.cronTime.source).toBe(CronExpression.EVERY_HOUR);
    await module.close();
  });
});
