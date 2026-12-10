import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../../generated/prisma/client';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { QuoteRequest } from '../../../core/domain/entities/quote-request.entity';
import { QuoteRequestNotFound } from '../../../core/domain/errors/quote-request-not-found.error';
import { QuoteRequestRepository } from '../../../core/domain/ports/quote-request.repository';
import { QUOTE_REQUEST_INCLUDE, QuoteRequestPrismaMapper } from './quote-request-prisma.mapper';

/** Solicitud de cotización en PostgreSQL, en lo que necesita CU-14: su estado y el número de sus cotizaciones. */
@Injectable()
export class PrismaQuoteRequestRepository implements QuoteRequestRepository {
  constructor(private readonly clients: PrismaClientProvider) {}

  async findById(id: number): Promise<QuoteRequest | null> {
    const row = await this.clients.current().quoteRequest.findUnique({ where: { id }, include: QUOTE_REQUEST_INCLUDE });
    return row ? QuoteRequestPrismaMapper.toDomain(row) : null;
  }

  // `SELECT … FOR UPDATE` toma el bloqueo de la fila; el resto de la transacción la lee ya bloqueada.
  async findByIdForUpdate(id: number): Promise<QuoteRequest | null> {
    await this.clients.current().$queryRaw`SELECT id FROM quote_request WHERE id = ${id} FOR UPDATE`;
    return await this.findById(id);
  }

  // El incremento es un solo `UPDATE … SET last_quote_sequence = last_quote_sequence + 1 … RETURNING`: la base
  // bloquea la fila hasta que termina la transacción, así que dos pedidos simultáneos reciben números distintos (RN04).
  async reserveQuotationSequence(requestId: number): Promise<number> {
    try {
      const row = await this.clients.current().quoteRequest.update({
        where: { id: requestId },
        data: { lastQuoteSequence: { increment: 1 } },
        select: { lastQuoteSequence: true },
      });
      return row.lastQuoteSequence;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new QuoteRequestNotFound(requestId);
      }
      throw error;
    }
  }

  async save(request: QuoteRequest): Promise<void> {
    await this.clients.current().quoteRequest.update({
      where: { id: request.getId() },
      data: { status: QuoteRequestPrismaMapper.statusConnect(request.getStatus()) },
    });
  }
}
