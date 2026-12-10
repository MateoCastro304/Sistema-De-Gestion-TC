import { QuotationRequestClosed } from '../errors/quotation-request-closed.error';

/** Estados de la solicitud de cotización (RN45). */
export type QuoteRequestStatus = 'PENDING' | 'IN_QUOTATION' | 'CONCLUDED' | 'DISMISSED';

/**
 * Solicitud de cotización, vista desde lo que necesita cotizar (CU-14): si admite cotizaciones nuevas y en qué
 * estado queda según tenga o no cotizaciones (RN05, RN45). El número de orden de cada cotización lo entrega el
 * repositorio de forma atómica: la entidad no lo lleva.
 */
export class QuoteRequest {
  private constructor(
    private readonly _id: number,
    private readonly _number: number,
    private _status: QuoteRequestStatus,
    private readonly _managerFactoryId: number,
  ) {}

  static reconstruct(props: {
    id: number;
    number: number;
    status: QuoteRequestStatus;
    managerFactoryId: number;
  }): QuoteRequest {
    return new QuoteRequest(props.id, props.number, props.status, props.managerFactoryId);
  }

  /** Solo una solicitud pendiente o en cotización admite cotizaciones nuevas (RN05). */
  assertOpen(): void {
    if (this._status === 'CONCLUDED' || this._status === 'DISMISSED') {
      throw new QuotationRequestClosed();
    }
  }

  /** Se crea una cotización: una solicitud pendiente pasa a estar en cotización (T2). */
  openQuotation(): void {
    this.assertOpen();
    if (this._status === 'PENDING') {
      this._status = 'IN_QUOTATION';
    }
  }

  /** Se elimina una cotización: sin ninguna otra, la solicitud vuelve a estar pendiente (T4). */
  releaseQuotation(remainingQuotations: number): void {
    if (this._status === 'IN_QUOTATION' && remainingQuotations === 0) {
      this._status = 'PENDING';
    }
  }

  getId(): number {
    return this._id;
  }
  getNumber(): number {
    return this._number;
  }
  getStatus(): QuoteRequestStatus {
    return this._status;
  }
  getManagerFactoryId(): number {
    return this._managerFactoryId;
  }
}
