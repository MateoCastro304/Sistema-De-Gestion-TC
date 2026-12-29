import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../../shared/clock/clock.port';
import { TransactionManagerPort } from '../../../../../../shared/transaction/transaction-manager.port';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { QuoteRequestNotFound } from '../../../domain/errors/quote-request-not-found.error';
import { PartDirectory } from '../../../domain/ports/part-directory.port';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';
import { QuoteRequestRepository } from '../../../domain/ports/quote-request.repository';
import { ItemPartsAndFiles } from '../../item-parts-and-files';

/** Caso de uso: eliminar el borrador de una cotización (CU-14, A10). */
@Injectable()
export class DeleteQuotation {
  constructor(
    private readonly quotations: QuotationRepository,
    private readonly requests: QuoteRequestRepository,
    private readonly parts: PartDirectory,
    private readonly transactions: TransactionManagerPort,
    private readonly clock: ClockPort,
  ) {}

  /**
   * Elimina un borrador con sus ítems (CU-14, A10). Las piezas que solo figuraban en sus ítems se eliminan (RN47) y
   * los archivos quedan sin pieza. Si era la única cotización de la solicitud, esta vuelve a pendiente (T4); si las que
   * quedan permiten cerrarla, pasa a concretada (T5). Todo se guarda junto, con la solicitud bloqueada para que una
   * creación simultánea no deje su estado desactualizado.
   */
  async execute(input: { quotationId: number; userId: number }): Promise<void> {
    const quotation = await this.quotations.findById(input.quotationId);
    if (!quotation) {
      throw new QuotationNotFound(input.quotationId);
    }
    quotation.assertDeletable();

    await this.transactions.runInTransaction(async () => {
      // La solicitud se lee ya bloqueada: si otro EC está creando una cotización para ella, esperamos a que termine y
      // la tenemos en cuenta, así la solicitud no vuelve a pendiente teniendo una.
      const request = await this.requests.findByIdForUpdate(quotation.getQuoteRequestId());
      if (!request) {
        throw new QuoteRequestNotFound(quotation.getQuoteRequestId());
      }
      await this.quotations.delete(quotation.getId());
      await ItemPartsAndFiles.deleteUnused(
        this.parts,
        this.quotations,
        quotation.getItems().flatMap((item) => item.partIds()),
      );
      const remaining = await this.quotations.statusesByRequest(request.getId());
      const change = request.releaseQuotation(remaining, this.clock.now(), input.userId);
      if (change) {
        await this.requests.saveStatusChange(request.getId(), change);
      }
    });
  }
}
