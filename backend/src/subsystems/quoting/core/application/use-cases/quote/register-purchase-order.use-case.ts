import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../../shared/clock/clock.port';
import { TransactionManagerPort } from '../../../../../../shared/transaction/transaction-manager.port';
import { AwardSelection } from '../../../domain/entities/quotation.entity';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { QuotationNotQuoted } from '../../../domain/errors/quotation-not-quoted.error';
import { QuoteRequestNotFound } from '../../../domain/errors/quote-request-not-found.error';
import { QuotingValidationError } from '../../../domain/errors/quoting-validation.error';
import { PurchaseOrderDocuments } from '../../../domain/ports/purchase-order-documents.port';
import { PurchaseOrderRepository } from '../../../domain/ports/purchase-order.repository';
import { QuotationHeaderReader } from '../../../domain/ports/quotation-header-reader.port';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';
import { QuoteRequestRepository } from '../../../domain/ports/quote-request.repository';
import { WorkOrderCreator } from '../../../domain/ports/work-order-creator.port';
import type { PurchaseOrderInput } from '../../../domain/value-objects/purchase-order.vo';

export type RegisterPurchaseOrderInput = {
  quotationId: number;
  order: PurchaseOrderInput;
  items: AwardSelection[];
  userId: number;
};

/**
 * Caso de uso: registrar la orden de compra que adjudica la cotización (CU-23, RN33, C8, C9). En una sola
 * transacción adjudica los ítems, guarda la orden, crea la orden de trabajo de cada ítem adjudicado y hace que la
 * solicitud evalúe su cierre (T5). Si algo falla no queda nada. Devuelve el id de la cotización.
 */
@Injectable()
export class RegisterPurchaseOrder {
  constructor(
    private readonly quotations: QuotationRepository,
    private readonly headers: QuotationHeaderReader,
    private readonly requests: QuoteRequestRepository,
    private readonly orders: PurchaseOrderRepository,
    private readonly documents: PurchaseOrderDocuments,
    private readonly workOrders: WorkOrderCreator,
    private readonly transactions: TransactionManagerPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(input: RegisterPurchaseOrderInput): Promise<{ quotationId: number }> {
    const quotation = await this.quotations.findById(input.quotationId);
    if (!quotation) {
      throw new QuotationNotFound(input.quotationId);
    }
    const { documentId } = input.order;
    if (documentId !== null && !(await this.documents.find(input.quotationId, documentId))) {
      throw RegisterPurchaseOrder.unavailableDocument();
    }

    const quotationCode = (await this.headers.read(input.quotationId)).code;
    const at = this.clock.now();
    await this.transactions.runInTransaction(async () => {
      const outcome = quotation.award({
        quotationCode,
        order: input.order,
        items: input.items,
        today: this.clock.today(),
        at,
        userId: input.userId,
      });
      // Escritura condicional: si otro pedido ya adjudicó la cotización, este no escribe nada (la orden es única).
      if (!(await this.quotations.saveStatusChange(input.quotationId, outcome.change))) {
        throw new QuotationNotQuoted();
      }
      // Lo bloquea hasta confirmar: si la limpieza de documentos sin usar lo reservó desde que se encontró, no se usa.
      if (documentId !== null && !(await this.documents.hold(input.quotationId, documentId))) {
        throw RegisterPurchaseOrder.unavailableDocument();
      }
      await this.orders.saveAgreedPrices(quotation);
      await this.orders.add({
        quotationId: input.quotationId,
        order: outcome.order,
        registeredByUserId: input.userId,
        registeredAt: at,
      });
      for (const award of outcome.awards) {
        await this.workOrders.createFor({
          quoteItemId: RegisterPurchaseOrder.idOf(award.item.getId()),
          agreedDeliveryDate: award.agreedDeliveryDate,
          hasMaterial: award.hasMaterial,
          userId: input.userId,
          at,
        });
      }
      await this.closeRequest(quotation.getQuoteRequestId(), at);
    });
    return { quotationId: input.quotationId };
  }

  /** La solicitud, bloqueada, decide con los estados de todas sus cotizaciones si pasa a concretada (T5). */
  private async closeRequest(requestId: number, at: Date): Promise<void> {
    const request = await this.requests.findByIdForUpdate(requestId);
    if (!request) {
      throw new QuoteRequestNotFound(requestId);
    }
    const closure = request.evaluateClosure(await this.quotations.statusesByRequest(requestId), at);
    if (closure) {
      await this.requests.saveStatusChange(requestId, closure);
    }
  }

  private static unavailableDocument(): QuotingValidationError {
    return new QuotingValidationError(
      'documentId',
      'El documento no se subió o no es de esta cotización: adjuntalo de nuevo',
    );
  }

  /** Un ítem guardado siempre tiene id: lo contrario es un error de programación. */
  private static idOf(itemId: number | null): number {
    if (itemId === null) {
      throw new Error('Un ítem adjudicado todavía no se guardó: no tiene id');
    }
    return itemId;
  }
}
