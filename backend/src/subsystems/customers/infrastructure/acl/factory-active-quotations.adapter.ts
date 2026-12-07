import { Injectable } from '@nestjs/common';
import { PrismaClientProvider } from '../../../../shared/infrastructure/prisma/prisma-client.provider';
import { BlockingQuotation } from '../../core/domain/errors/factory-has-active-quotations.error';
import { FactoryActiveQuotationsPort } from '../../core/domain/ports/factory-active-quotations.port';

/**
 * Las cotizaciones son del subsistema de cotizaciones (ADR-014). Mientras ese subsistema no ofrezca un
 * caso de uso para consultarlas, este adaptador las lee de solo lectura: no escribe nada ajeno.
 * Las no finales son las que están en borrador o cotizadas.
 */
@Injectable()
export class FactoryActiveQuotationsAdapter extends FactoryActiveQuotationsPort {
  constructor(private readonly clients: PrismaClientProvider) {
    super();
  }

  async findBlockingQuotations(factoryId: number): Promise<BlockingQuotation[]> {
    const quotes = await this.clients.current().quote.findMany({
      where: {
        status: { scope: 'QUOTE', name: { in: ['DRAFT', 'QUOTED'] } },
        quoteRequest: { managerFactoryId: factoryId },
      },
      select: { id: true, sequence: true, quoteRequest: { select: { number: true } } },
      orderBy: { id: 'asc' },
    });
    return quotes.map((quote) => ({ id: quote.id, number: `COT-${quote.quoteRequest.number}-${quote.sequence}` }));
  }
}
