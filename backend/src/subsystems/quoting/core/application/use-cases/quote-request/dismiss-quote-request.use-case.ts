import { Injectable } from '@nestjs/common';
import { QuoteRequestRepository } from '../../../domain/ports/quote-request.repository';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';
import { PartDirectory } from '../../../domain/ports/part-directory.port';
import { TransactionManagerPort } from '../../../../../../shared/transaction/transaction-manager.port';
import { ClockPort } from '../../../../../../shared/clock/clock.port';
import { QuoteRequestNotFound } from '../../../domain/errors/quote-request-not-found.error';
import { ItemPartsAndFiles } from '../../item-parts-and-files';

/** Caso de uso: desestimar una solicitud de cotización (HU-62). */
@Injectable()
export class DismissQuoteRequest {
  constructor(
    private readonly requests: QuoteRequestRepository,
    private readonly quotations: QuotationRepository,
    private readonly parts: PartDirectory,
    private readonly transactions: TransactionManagerPort,
    private readonly clock: ClockPort,
  ) {}

  /**
   * Cierra la solicitud con su motivo y elimina sus borradores; las piezas que solo figuraban en ellos se eliminan
   * (RN47). Todo se guarda junto, con la solicitud bloqueada para que una creación simultánea no le deje un borrador
   * a una solicitud ya cerrada.
   */
  async execute(input: { requestId: number; reason: string; userId: number }): Promise<void> {
    await this.transactions.runInTransaction(async () => {
      const { change, drafts } = await this.dismiss(input);

      for (const draft of drafts) {
        if (!(await this.quotations.deleteDraft(draft.getId()))) {
          // La emitieron mientras se desestimaba: al evaluar de nuevo, la solicitud la rechaza y se revierte todo.
          await this.dismiss(input);
        }
      }
      await ItemPartsAndFiles.deleteUnused(
        this.parts,
        this.quotations,
        drafts.flatMap((draft) => draft.getItems().flatMap((item) => item.partIds())),
      );
      await this.requests.saveStatusChange(input.requestId, change);
    });
  }

  /** Lee la solicitud bloqueada y sus cotizaciones, y la desestima si ninguna lo impide. */
  private async dismiss(input: { requestId: number; reason: string; userId: number }) {
    const request = await this.requests.findByIdForUpdate(input.requestId);
    if (!request) {
      throw new QuoteRequestNotFound(input.requestId);
    }
    const quotations = await this.quotations.findByRequest(input.requestId);
    const change = request.dismiss({
      quotations: quotations.map((quotation) => ({
        id: quotation.getId(),
        sequence: quotation.getSequence(),
        status: quotation.getStatus(),
        expiresAt: quotation.getExpiresAt(),
      })),
      today: this.clock.today(),
      reason: input.reason,
      at: this.clock.now(),
      userId: input.userId,
    });
    return { change, drafts: quotations.filter((quotation) => quotation.isDraft()) };
  }
}
