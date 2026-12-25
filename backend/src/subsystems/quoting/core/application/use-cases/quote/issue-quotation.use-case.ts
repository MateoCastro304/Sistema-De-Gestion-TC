import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../../shared/clock/clock.port';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';

/** Caso de uso: emitir el borrador de una cotización (CU-14, C4). */
@Injectable()
export class IssueQuotation {
  constructor(
    private readonly quotations: QuotationRepository,
    private readonly clock: ClockPort,
  ) {}

  /**
   * Emite el borrador (CU-14, C4): lo pasa a cotizado con la fecha de hoy y su vencimiento, y guarda los importes
   * calculados con los datos vigentes (RN25). Devuelve el id de la cotización.
   */
  async execute(input: { quotationId: number }): Promise<{ quotationId: number }> {
    const quotation = await this.quotations.findById(input.quotationId);
    if (!quotation) {
      throw new QuotationNotFound(input.quotationId);
    }
    quotation.issue(this.clock.today());
    await this.quotations.save(quotation);
    return { quotationId: input.quotationId };
  }
}
