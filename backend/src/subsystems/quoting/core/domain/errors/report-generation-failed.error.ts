import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** El PDF no se pudo generar: la cotización no cambia y el pedido se puede reintentar (502 en la API). */
export class ReportGenerationFailed extends DomainError {
  readonly code = 'REPORT_GENERATION_FAILED';

  constructor() {
    super('No se pudo generar el PDF del informe. No se guardó ningún cambio: intentá de nuevo.');
  }
}
