import { BlockingQuotation } from '../errors/factory-has-active-quotations.error';

/**
 * Las cotizaciones de una fábrica que impiden darla de baja: las que todavía no están en un estado final
 * (borrador o cotizada). Las cotizaciones son de otro subsistema; las consulta un adaptador.
 */
export abstract class FactoryActiveQuotationsPort {
  abstract findBlockingQuotations(factoryId: number): Promise<BlockingQuotation[]>;
}
