import { Injectable } from '@nestjs/common';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { QuotationNotFound } from '../../../core/domain/errors/quotation-not-found.error';
import { QuotationHeader, QuotationHeaderReader } from '../../../core/domain/ports/quotation-header.reader';

const date = (value: Date): string => value.toISOString().slice(0, 10);

/** Lee de solo lectura los datos de la cotización que muestra el recurso y que no son de sus ítems. */
@Injectable()
export class PrismaQuotationHeaderReader implements QuotationHeaderReader {
  constructor(private readonly clients: PrismaClientProvider) {}

  async read(quotationId: number): Promise<QuotationHeader> {
    const quote = await this.clients.current().quote.findUnique({
      where: { id: quotationId },
      include: {
        status: true,
        responsible: { include: { employee: true } },
        quoteRequest: {
          include: {
            status: true,
            customer: { include: { factory: true } },
            assignedTo: { include: { employee: true } },
          },
        },
      },
    });
    if (!quote) {
      throw new QuotationNotFound(quotationId);
    }

    const request = quote.quoteRequest;
    const manager = request.customer;
    const factory = manager.factory;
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
        manager: { factoryId: String(manager.factoryId), id: String(manager.id), firstName: manager.name, lastName: manager.lastName },
        factory: { id: String(factory.id), legalName: factory.name, code: factory.code, paymentTerms: factory.paymentTerms },
        assignee: {
          id: request.assignedTo.id,
          firstName: request.assignedTo.employee.firstName,
          lastName: request.assignedTo.employee.lastName,
        },
      },
      responsible: {
        id: quote.responsible.id,
        firstName: quote.responsible.employee.firstName,
        lastName: quote.responsible.employee.lastName,
      },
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
