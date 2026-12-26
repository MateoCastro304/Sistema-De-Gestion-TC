import { Injectable } from '@nestjs/common';
import { GeneralDataInput } from '../../../domain/value-objects/quotation-general-data.vo';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';

/** El id de la cotización y los datos generales que cambian: solo se modifica lo que llega. */
export type ModifyQuotationGeneralDataInput = Partial<GeneralDataInput> & { quotationId: number };

/** Caso de uso: modificar los datos generales de un borrador (CU-14, A4). */
@Injectable()
export class ModifyQuotationGeneralData {
  constructor(private readonly quotations: QuotationRepository) {}

  /**
   * Modifica el dólar, el plazo de validez y las notas de un borrador (CU-14, A4). Cualquier EC puede hacerlo (D-73).
   * No registra historial (RN32) ni recalcula los importes de los ítems (RN28). Devuelve el id de la cotización.
   */
  async execute(input: ModifyQuotationGeneralDataInput): Promise<{ quotationId: number }> {
    const quotation = await this.quotations.findById(input.quotationId);
    if (!quotation) {
      throw new QuotationNotFound(input.quotationId);
    }
    quotation.modifyGeneralData({
      exchangeRate: input.exchangeRate,
      validityDays: input.validityDays,
      notes: input.notes,
    });
    await this.quotations.save(quotation);
    return { quotationId: input.quotationId };
  }
}
