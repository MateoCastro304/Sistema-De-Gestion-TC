import { Injectable } from '@nestjs/common';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { QuotationNotFound } from '../../../core/domain/errors/quotation-not-found.error';
import { QuotationHeaderReader, QuotationRecord } from '../../../core/domain/ports/quotation-header-reader.port';

const date = (value: Date): string => value.toISOString().slice(0, 10);

/** Lee de solo lectura la cotización y su solicitud, que son de `quoting`. */
@Injectable()
export class PrismaQuotationHeaderReader implements QuotationHeaderReader {
  constructor(private readonly clients: PrismaClientProvider) {}

  async read(quotationId: number): Promise<QuotationRecord> {
    const quote = await this.clients.current().quote.findUnique({
      where: { id: quotationId },
      include: { status: true, quoteRequest: { include: { status: true } } },
    });
    if (!quote) {
      throw new QuotationNotFound(quotationId);
    }

    const request = quote.quoteRequest;
    const generalDiscountPercentage = quote.generalDiscountPercentage?.toNumber() ?? null;
    return {
      id: quote.id,
      code: `COT-${request.number}-${quote.sequence}`,
      sequence: quote.sequence,
      status: quote.status.name,
      request: {
        id: request.id,
        code: `COT-${request.number}`,
        status: request.status.name,
        requestDate: date(request.requestDate),
        customerReference: request.customerReference,
        description: request.description,
        managerFactoryId: request.managerFactoryId,
        managerId: request.managerCustomerId,
        assigneeUserId: request.assignedUserId,
      },
      responsibleUserId: quote.responsibleUserId,
      currency: quote.currency,
      exchangeRate: quote.exchangeRate.toNumber(),
      validityDays: quote.validityDays,
      notes: quote.notes,
      createdAt: quote.createdAt.toISOString(),
      quotedAt: quote.quotedAt ? date(quote.quotedAt) : null,
      expiresAt: quote.expiresAt ? date(quote.expiresAt) : null,
      commercialConditions: {
        paymentTerms: quote.paymentTerms,
        generalDiscount:
          generalDiscountPercentage === null
            ? null
            : { percentage: generalDiscountPercentage, reason: quote.generalDiscountReason ?? '' },
        downPaymentPercentage: quote.downPaymentPercentage?.toNumber() ?? null,
      },
    };
  }
}
