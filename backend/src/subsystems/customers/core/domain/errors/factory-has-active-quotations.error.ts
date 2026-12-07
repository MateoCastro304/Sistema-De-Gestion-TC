import { DomainError } from '../../../../../shared/domain/errors/domain.error';

export type BlockingQuotation = { id: number; number: string };

/** La baja se rechaza: la fábrica tiene cotizaciones que no están en un estado final. */
export class FactoryHasActiveQuotations extends DomainError {
  readonly code = 'FACTORY_HAS_ACTIVE_QUOTATIONS';

  constructor(readonly blockingQuotations: readonly BlockingQuotation[]) {
    super(
      `No es posible dar de baja el cliente: tiene ${blockingQuotations.length} ${
        blockingQuotations.length === 1 ? 'cotización' : 'cotizaciones'
      } en curso`,
    );
  }
}
