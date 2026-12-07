import { FactoryActiveQuotationsPort } from '../../../core/domain/ports/factory-active-quotations.port';
import { BlockingQuotation } from '../../../core/domain/errors/factory-has-active-quotations.error';

/** Fake para los specs: las cotizaciones en curso se cargan a mano. No se usa en runtime. */
export class FactoryActiveQuotationsFake extends FactoryActiveQuotationsPort {
  private readonly byFactory = new Map<number, BlockingQuotation[]>();

  add(factoryId: number, quotation: BlockingQuotation): void {
    this.byFactory.set(factoryId, [...(this.byFactory.get(factoryId) ?? []), quotation]);
  }

  async findBlockingQuotations(factoryId: number): Promise<BlockingQuotation[]> {
    return this.byFactory.get(factoryId) ?? [];
  }
}
