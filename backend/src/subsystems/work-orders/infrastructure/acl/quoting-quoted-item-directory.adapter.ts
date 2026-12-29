import { Injectable } from '@nestjs/common';
import { FindItemIdsByDescription } from '../../../quoting/core/application/use-cases/quote-item/find-item-ids-by-description.use-case';
import { GetWorkOrderItemData } from '../../../quoting/core/application/use-cases/quote-item/get-work-order-item-data.use-case';
import { GetWorkOrderItemSummaries } from '../../../quoting/core/application/use-cases/quote-item/get-work-order-item-summaries.use-case';
import {
  QuotedItemDetail,
  QuotedItemDirectory,
  QuotedItemSummary,
} from '../../core/domain/ports/quoted-item-directory.port';

/** Los ítems cotizados son de `quoting`: este adaptador llama a sus casos de uso. */
@Injectable()
export class QuotingQuotedItemDirectoryAdapter extends QuotedItemDirectory {
  constructor(
    private readonly findItemIds: FindItemIdsByDescription,
    private readonly getSummaries: GetWorkOrderItemSummaries,
    private readonly getData: GetWorkOrderItemData,
  ) {
    super();
  }

  async findIdsByDescription(text: string): Promise<number[]> {
    return await this.findItemIds.execute(text);
  }

  async summaries(itemIds: number[]): Promise<QuotedItemSummary[]> {
    return await this.getSummaries.execute(itemIds);
  }

  async detail(itemId: number): Promise<QuotedItemDetail> {
    return await this.getData.execute(itemId);
  }
}
