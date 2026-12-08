import { Injectable } from '@nestjs/common';
import { Quotation } from '../../../core/domain/entities/quotation.entity';
import { QuotationRepository } from '../../../core/domain/ports/quotation.repository';

/** Repositorio en memoria para los specs de los casos de uso. No se usa en runtime. */
@Injectable()
export class QuotationInMemoryRepository implements QuotationRepository {
  private readonly quotations = new Map<number, Quotation>();
  private nextItemId = 1;

  /** Deja una cotización ya armada, tal como si estuviera guardada. */
  seed(quotation: Quotation): Quotation {
    this.quotations.set(quotation.getId(), quotation);
    return quotation;
  }

  async findById(id: number): Promise<Quotation | null> {
    return this.quotations.get(id) ?? null;
  }

  async save(quotation: Quotation): Promise<Quotation> {
    const saved = Quotation.reconstruct({
      id: quotation.getId(),
      quoteRequestId: quotation.getQuoteRequestId(),
      factoryId: quotation.getFactoryId(),
      status: quotation.getStatus(),
      currency: quotation.getCurrency(),
      generalDiscountPercentage: quotation.getGeneralDiscountPercentage(),
      downPaymentPercentage: quotation.getDownPaymentPercentage(),
      paymentTerms: quotation.getPaymentTerms(),
      generalDiscountReason: quotation.getGeneralDiscountReason(),
      items: quotation.getItems().map((item) => (item.getId() === null ? item.withId(this.nextItemId++) : item)),
    });
    this.quotations.set(saved.getId(), saved);
    return saved;
  }

  async countItemsUsingPart(partId: number): Promise<number> {
    return Array.from(this.quotations.values())
      .flatMap((quotation) => quotation.getItems())
      .filter((item) => item.getPartId() === partId).length;
  }

  async countIssuedQuotationsByPart(partIds: number[]): Promise<Map<number, number>> {
    const counts = new Map<number, number>(partIds.map((id) => [id, 0]));
    for (const quotation of this.quotations.values()) {
      if (quotation.isDraft()) continue;
      for (const partId of new Set(quotation.getItems().map((item) => item.getPartId()))) {
        if (counts.has(partId)) counts.set(partId, (counts.get(partId) ?? 0) + 1);
      }
    }
    return counts;
  }
}
