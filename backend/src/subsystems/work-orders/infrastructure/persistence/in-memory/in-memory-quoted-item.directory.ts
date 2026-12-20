import { TextKey } from '../../../../../shared/domain/text-key';
import {
  QuotedItemDetail,
  QuotedItemDirectory,
  QuotedItemSummary,
} from '../../../core/domain/ports/quoted-item-directory.port';

/** Ítems cotizados en memoria. Registra lo que se pidió, para que los specs lo comprueben. */
export class InMemoryQuotedItemDirectory extends QuotedItemDirectory {
  readonly searches: string[] = [];
  readonly summaryRequests: number[][] = [];
  private readonly items = new Map<number, QuotedItemDetail>();

  add(itemId: number, overrides: Partial<QuotedItemDetail> = {}): void {
    this.items.set(itemId, {
      itemId,
      description: 'Eje de transmisión',
      quantity: 4,
      quotation: { id: 31, code: 'COT-123-1', itemId, itemPosition: 1 },
      factory: { id: '1', legalName: 'EDASA', code: 'EDA' },
      manager: { factoryId: '1', id: '2', firstName: 'Laura', lastName: 'Gómez' },
      part: {
        id: 7,
        drawingNumber: 'EDA-PL-1043',
        revision: null,
        variant: null,
        internalCode: null,
        name: 'Eje de transmisión',
      },
      itemType: 'SINGLE_PART',
      componentCount: 0,
      deliveryDays: 10,
      plannedSteps: [],
      documents: [],
      ...overrides,
    });
  }

  async findIdsByDescription(text: string): Promise<number[]> {
    this.searches.push(text);
    const key = TextKey.create(text).getValue();
    return [...this.items.values()]
      .filter((item) => TextKey.create(item.description).getValue().includes(key))
      .map((item) => item.itemId);
  }

  async summaries(itemIds: number[]): Promise<QuotedItemSummary[]> {
    this.summaryRequests.push(itemIds);
    return itemIds.flatMap((id) => {
      const item = this.items.get(id);
      if (!item) return [];
      const { itemId, description, quantity, quotation, factory, manager, part } = item;
      return [{ itemId, description, quantity, quotation, factory, manager, part }];
    });
  }

  async detail(itemId: number): Promise<QuotedItemDetail> {
    const item = this.items.get(itemId);
    if (!item) throw new Error(`Ítem ${itemId} inexistente en el fake`);
    return item;
  }
}
