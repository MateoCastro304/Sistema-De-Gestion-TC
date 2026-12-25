import { Injectable, Logger } from '@nestjs/common';
import { ClockPort } from '../../../../../../shared/clock/clock.port';
import { TransactionManagerPort } from '../../../../../../shared/transaction/transaction-manager.port';
import { QuoteRequestNotFound } from '../../../domain/errors/quote-request-not-found.error';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';
import { QuoteRequestRepository } from '../../../domain/ports/quote-request.repository';

export type ExpireOverdueQuotationsResult = {
  expired: number;
  failed: number;
};

/**
 * Caso de uso: el control diario de vencimiento de ofertas (CU-22, RN29, ADR-025). Vence las cotizaciones cotizadas
 * cuyo vencimiento es anterior al día y, por cada una, su solicitud evalúa su cierre (T5). Lo dispara el sistema, sin
 * usuario: los cambios quedan en el historial como del sistema.
 *
 * - Idempotente: cada cambio es una escritura condicional; lo que no escribió no sigue.
 * - Se pone al día solo: busca todo lo pendiente, no solo lo que venció ayer.
 * - Aísla cada cotización en su propia transacción, con el cierre de su solicitud: si algo falla, no queda nada de
 *   ella, se registra en el log (RNF13) y se reintenta en la corrida siguiente.
 */
@Injectable()
export class ExpireOverdueQuotations {
  private readonly logger = new Logger(ExpireOverdueQuotations.name);

  constructor(
    private readonly quotations: QuotationRepository,
    private readonly requests: QuoteRequestRepository,
    private readonly transactions: TransactionManagerPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(): Promise<ExpireOverdueQuotationsResult> {
    const today = this.clock.today();
    const result: ExpireOverdueQuotationsResult = { expired: 0, failed: 0 };

    for (const quotationId of await this.quotations.findIdsToExpire(today)) {
      try {
        if (await this.transactions.runInTransaction(() => this.expire(quotationId, today))) result.expired += 1;
      } catch (error) {
        result.failed += 1;
        this.logger.error(`No se pudo vencer la cotización ${quotationId}: ${String(error)}`);
      }
    }
    return result;
  }

  /** Vence una cotización y su solicitud evalúa el cierre. `false` si ya no había que vencerla. */
  private async expire(quotationId: number, today: string): Promise<boolean> {
    const at = this.clock.now();
    const quotation = await this.quotations.findById(quotationId);
    const change = quotation?.expire(today, at);
    if (!quotation || !change || !(await this.quotations.saveStatusChange(quotationId, change))) {
      return false;
    }

    // Bloqueada, para decidir con los estados de todas sus cotizaciones sin que otra cambie en el medio.
    const request = await this.requests.findByIdForUpdate(quotation.getQuoteRequestId());
    if (!request) {
      throw new QuoteRequestNotFound(quotation.getQuoteRequestId());
    }
    const closure = request.evaluateClosure(await this.quotations.statusesByRequest(request.getId()), at);
    if (closure) {
      await this.requests.saveStatusChange(request.getId(), closure);
    }
    return true;
  }
}
