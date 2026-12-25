import { Injectable } from '@nestjs/common';
import { TransactionManagerPort } from '../../../../../../shared/transaction/transaction-manager.port';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';
import {
  CommercialConditions,
  CommercialConditionsInput,
} from '../../../domain/value-objects/commercial-conditions.vo';

export type ApplyCommercialConditionsInput = {
  quotationId: number;
  conditions: CommercialConditionsInput;
};

@Injectable()
export class ApplyCommercialConditions {
  constructor(
    private readonly quotations: QuotationRepository,
    private readonly transactions: TransactionManagerPort,
  ) {}

  /**
   * Registra o reemplaza las condiciones comerciales de un borrador y recalcula los precios (CU-14.3). Los datos se
   * validan antes de buscar la cotización (orden de validaciones del contrato §3.14).
   */
  async execute(input: ApplyCommercialConditionsInput): Promise<void> {
    const conditions = CommercialConditions.create(input.conditions);
    const quotation = await this.quotations.findById(input.quotationId);
    if (!quotation) {
      throw new QuotationNotFound(input.quotationId);
    }
    quotation.applyCommercialConditions(conditions);

    await this.transactions.runInTransaction(async () => {
      await this.quotations.save(quotation);
    });
  }
}
