import { ConflictError } from '../../../../../shared/domain/errors/conflict.error';

/** Un borrador no tiene informe: primero se emite (CU-20). */
export class QuotationNotIssued extends ConflictError {
  readonly code = 'QUOTATION_NOT_ISSUED';

  constructor() {
    super('La cotización está en borrador: emitila para generar el informe.');
  }
}
