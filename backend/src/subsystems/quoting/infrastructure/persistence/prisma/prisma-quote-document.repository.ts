import { Injectable } from '@nestjs/common';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { NewQuoteDocument, QuoteDocumentRepository } from '../../../core/domain/ports/quote-document.repository';

@Injectable()
export class PrismaQuoteDocumentRepository extends QuoteDocumentRepository {
  constructor(private readonly clients: PrismaClientProvider) {
    super();
  }

  async add(document: NewQuoteDocument): Promise<void> {
    const { quotationId, components, discounts, ...data } = document;
    await this.clients.current().quoteDocument.create({
      data: { ...data, quoteId: quotationId, componentsDetail: components, discountsDetail: discounts },
    });
  }
}
