import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { PrismaClientProvider } from '../../../shared/infrastructure/prisma/prisma-client.provider';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { TransactionManagerPort } from '../../../shared/transaction/transaction-manager.port';
import { AssigneeDirectory } from '../core/domain/ports/assignee-directory.port';
import { QuoteRequestRepository } from '../core/domain/ports/quote-request.repository';
import { RequestDocuments } from '../core/domain/ports/request-documents.port';
import { RequesterDirectory } from '../core/domain/ports/requester-directory.port';
import { FindItemIdsByDescription } from '../core/application/use-cases/find-item-ids-by-description.use-case';
import { GetWorkOrderItemData } from '../core/application/use-cases/get-work-order-item-data.use-case';
import { WorkOrderItemReader } from '../core/domain/ports/work-order-item-reader.port';
import { PrismaWorkOrderItemReader } from './persistence/prisma/prisma-work-order-item.reader';
import { CustomersRequesterDirectoryAdapter } from './acl/customers-requester-directory.adapter';
import { FilesRequestDocumentsAdapter } from './acl/files-request-documents.adapter';
import { IdentityAssigneeDirectoryAdapter } from './acl/identity-assignee-directory.adapter';
import { QuotationRequestsController } from './http/controllers/quotation-requests.controller';
import { PrismaQuoteRequestRepository } from './persistence/prisma/prisma-quote-request.repository';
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
    expect(module.get(WorkOrderItemReader)).toBeInstanceOf(PrismaWorkOrderItemReader);
    expect(module.get(FindItemIdsByDescription)).toBeDefined();
    expect(module.get(GetWorkOrderItemData)).toBeDefined();
    await module.close();
  });
});
