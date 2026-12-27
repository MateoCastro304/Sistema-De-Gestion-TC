import { Injectable } from '@nestjs/common';
import { NewQuotation, Quotation, QuotationStatus } from '../../../core/domain/entities/quotation.entity';
import { QuoteItem } from '../../../core/domain/entities/quote-item.entity';
import { StatusChange } from '../../../core/domain/value-objects/status-change.vo';
import { GeneralData } from '../../../core/domain/value-objects/quotation-general-data.vo';
import { QuotationRepository } from '../../../core/domain/ports/quotation.repository';

/** Repositorio en memoria para los specs de los casos de uso. No se usa en runtime. */
@Injectable()
export class QuotationInMemoryRepository implements QuotationRepository {
  private readonly quotations = new Map<number, Quotation>();
  /**
   * El estado guardado de cada cotización. Las entidades que entrega son las mismas que guarda, así que un cambio de
   * estado sin guardar se vería: este mapa es lo que la base tendría.
   */
  private readonly storedStatuses = new Map<number, QuotationStatus>();
  /** Los cambios de estado registrados, en orden, para que los specs los comprueben. */
  readonly statusChanges: { quotationId: number; change: StatusChange<QuotationStatus> }[] = [];
  private nextItemId = 1;
  private nextQuotationId = 1000;

  /** Deja una cotización ya armada, tal como si estuviera guardada. */
  seed(quotation: Quotation): Quotation {
    this.quotations.set(quotation.getId(), quotation);
    this.storedStatuses.set(quotation.getId(), quotation.getStatus());
    // Los ids que se den después no tienen que pisar a los sembrados.
    const seeded = quotation.getItems().flatMap((item) => item.tree().map((node) => node.getId() ?? 0));
    this.nextItemId = Math.max(this.nextItemId, ...seeded.map((id) => id + 1));
    return quotation;
  }

  async findById(id: number): Promise<Quotation | null> {
    return this.quotations.get(id) ?? null;
  }

  async findByRequest(requestId: number): Promise<Quotation[]> {
    return Array.from(this.quotations.values())
      .filter((quotation) => quotation.getQuoteRequestId() === requestId)
      .sort((a, b) => a.getId() - b.getId());
  }

  async create(draft: NewQuotation): Promise<Quotation> {
    const created = Quotation.reconstruct({
      id: this.nextQuotationId++,
      quoteRequestId: draft.quoteRequestId,
      factoryId: draft.factoryId,
      status: 'DRAFT',
      currency: draft.currency,
      generalDiscountPercentage: null,
      downPaymentPercentage: null,
      items: [],
      details: {
        sequence: draft.sequence,
        responsibleUserId: draft.responsibleUserId,
        general: draft.general,
        quotedAt: null,
        expiresAt: null,
      },
    });
    this.quotations.set(created.getId(), created);
    this.storedStatuses.set(created.getId(), 'DRAFT');
    return created;
  }

  async delete(quotationId: number): Promise<void> {
    this.quotations.delete(quotationId);
    this.storedStatuses.delete(quotationId);
  }

  /** Como la base: borra solo si la cotización guardada sigue en borrador. */
  async deleteDraft(quotationId: number): Promise<boolean> {
    if (this.storedStatuses.get(quotationId) !== 'DRAFT') {
      return false;
    }
    await this.delete(quotationId);
    return true;
  }

  async countByRequest(requestId: number): Promise<number> {
    return Array.from(this.quotations.values()).filter((quotation) => quotation.getQuoteRequestId() === requestId)
      .length;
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
      items: quotation.getItems().map((item) => item.withIds(() => this.nextItemId++)),
      details: {
        sequence: quotation.getSequence(),
        responsibleUserId: quotation.getResponsibleUserId(),
        general: GeneralData.reconstruct({
          exchangeRate: quotation.getExchangeRate(),
          validityDays: quotation.getValidityDays(),
          notes: quotation.getNotes(),
        }),
        quotedAt: quotation.getQuotedAt(),
        expiresAt: quotation.getExpiresAt(),
      },
    });
    this.quotations.set(saved.getId(), saved);
    this.storedStatuses.set(saved.getId(), saved.getStatus());
    return saved;
  }

  async countItemsUsingPart(partId: number): Promise<number> {
    return this.allItems().filter((item) => item.getPartId() === partId).length;
  }

  async countItemsByPart(partIds: number[]): Promise<Map<number, number>> {
    const counts = new Map<number, number>(partIds.map((id) => [id, 0]));
    for (const item of this.allItems()) {
      if (counts.has(item.getPartId())) counts.set(item.getPartId(), (counts.get(item.getPartId()) ?? 0) + 1);
    }
    return counts;
  }

  async countIssuedQuotationsByPart(partIds: number[]): Promise<Map<number, number>> {
    const counts = new Map<number, number>(partIds.map((id) => [id, 0]));
    for (const quotation of this.quotations.values()) {
      if (quotation.isDraft()) continue;
      for (const partId of new Set(quotation.getItems().flatMap((item) => item.partIds()))) {
        if (counts.has(partId)) counts.set(partId, (counts.get(partId) ?? 0) + 1);
      }
    }
    return counts;
  }

  /** Todos los ítems guardados, incluidos los componentes. */
  private allItems(): QuoteItem[] {
    return Array.from(this.quotations.values()).flatMap((quotation) =>
      quotation.getItems().flatMap((item) => item.tree()),
    );
  }

  async findIdsToExpire(today: string): Promise<number[]> {
    return Array.from(this.quotations.values())
      .filter((quotation) => this.storedStatuses.get(quotation.getId()) === 'QUOTED')
      .filter((quotation) => quotation.getExpiresAt() !== null && (quotation.getExpiresAt() as string) < today)
      .map((quotation) => quotation.getId());
  }

  async statusesByRequest(requestId: number): Promise<QuotationStatus[]> {
    return Array.from(this.quotations.values())
      .filter((quotation) => quotation.getQuoteRequestId() === requestId)
      .map((quotation) => this.storedStatuses.get(quotation.getId()) as QuotationStatus);
  }

  /** Como la base: escribe solo si la cotización sigue en el estado de partida. */
  async saveStatusChange(quotationId: number, change: StatusChange<QuotationStatus>): Promise<boolean> {
    if (this.storedStatuses.get(quotationId) !== change.getFrom()) {
      return false;
    }
    this.storedStatuses.set(quotationId, change.getTo());
    this.statusChanges.push({ quotationId, change });
    return true;
  }
}
