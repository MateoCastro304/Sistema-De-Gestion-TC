import { AssigneeNotAvailable } from '../errors/assignee-not-available.error';
import { QuoteRequestClosed } from '../errors/quote-request-closed.error';
import { RequesterInactive } from '../errors/requester-inactive.error';
import type { QuoteRequestDetails } from '../value-objects/quote-request-details.vo';

/** Estados de la solicitud de cotización (RN45). */
export type QuoteRequestStatus = 'PENDING' | 'IN_QUOTATION' | 'CONCLUDED' | 'DISMISSED';

/** El encargado cliente que pide la cotización, con el estado suyo y el de su fábrica. */
export type Requester = {
  factoryId: number;
  managerId: number;
  factoryActive: boolean;
  managerActive: boolean;
};

export type NewQuoteRequest = {
  details: QuoteRequestDetails;
  requester: Requester;
  /** `null` si el usuario elegido no es un Encargado de Cotización activo. */
  assigneeId: number | null;
  createdByUserId: number;
  createdAt: Date;
};

export type QuoteRequestSnapshot = {
  id: number;
  number: number;
  status: QuoteRequestStatus;
  details: QuoteRequestDetails;
  factoryId: number;
  managerId: number;
  assigneeId: number;
  createdByUserId: number;
  createdAt: Date;
};

type QuoteRequestFields = Omit<QuoteRequestSnapshot, 'id' | 'number'> & {
  id: number | null;
  number: number | null;
};

/**
 * Solicitud de cotización (RN45). Nace pendiente (T1); al crearse la primera
 * cotización pasa a estar en cotización (T2) y vuelve a pendiente cuando se
 * elimina la última (T4). El número de orden de cada cotización lo entrega el
 * repositorio de forma atómica (RN04): la entidad no lo lleva.
 */
export class QuoteRequest {
  private constructor(private fields: QuoteRequestFields) {}

  /**
   * Registra una solicitud nueva, en `PENDING`. El número correlativo lo asigna
   * el repositorio al guardarla (RN04).
   */
  static create(input: NewQuoteRequest): QuoteRequest {
    const { requester, assigneeId } = input;

    if (!requester.factoryActive || !requester.managerActive) {
      throw new RequesterInactive();
    }
    if (assigneeId === null) {
      throw new AssigneeNotAvailable();
    }

    return new QuoteRequest({
      id: null,
      number: null,
      status: 'PENDING',
      details: input.details,
      factoryId: requester.factoryId,
      managerId: requester.managerId,
      assigneeId,
      createdByUserId: input.createdByUserId,
      createdAt: input.createdAt,
    });
  }

  static reconstruct(snapshot: QuoteRequestSnapshot): QuoteRequest {
    return new QuoteRequest({ ...snapshot });
  }

  /** Solo se agrega documentación mientras quede trabajo comercial pendiente. */
  ensureAcceptsDocuments(): void {
    if (this.isClosed()) {
      throw new QuoteRequestClosed('DOCUMENTS');
    }
  }

  /** Solo una solicitud pendiente o en cotización admite cotizaciones nuevas (RN05). */
  assertOpen(): void {
    if (this.isClosed()) {
      throw new QuoteRequestClosed('QUOTATIONS');
    }
  }

  /** Se crea una cotización: una solicitud pendiente pasa a estar en cotización (T2). */
  openQuotation(): void {
    this.assertOpen();
    if (this.fields.status === 'PENDING') {
      this.fields = { ...this.fields, status: 'IN_QUOTATION' };
    }
  }

  /** Se elimina una cotización: sin ninguna otra, la solicitud vuelve a estar pendiente (T4). */
  releaseQuotation(remainingQuotations: number): void {
    if (this.fields.status === 'IN_QUOTATION' && remainingQuotations === 0) {
      this.fields = { ...this.fields, status: 'PENDING' };
    }
  }

  /** El id lo da la base al guardarla: pedirlo antes es un error de programación. */
  getId(): number {
    if (this.fields.id === null) {
      throw new Error('La solicitud de cotización todavía no se guardó: no tiene id');
    }
    return this.fields.id;
  }

  /** `null` mientras no se haya guardado. */
  getNumber(): number | null {
    return this.fields.number;
  }

  /** `COT-n`; `null` mientras no se haya guardado. */
  getCode(): string | null {
    return this.fields.number === null ? null : `COT-${this.fields.number}`;
  }

  getStatus(): QuoteRequestStatus {
    return this.fields.status;
  }

  getDetails(): QuoteRequestDetails {
    return this.fields.details;
  }

  /** La fábrica del encargado que pide: la de sus cotizaciones. */
  getFactoryId(): number {
    return this.fields.factoryId;
  }

  getManagerId(): number {
    return this.fields.managerId;
  }

  getAssigneeId(): number {
    return this.fields.assigneeId;
  }

  getCreatedByUserId(): number {
    return this.fields.createdByUserId;
  }

  getCreatedAt(): Date {
    return this.fields.createdAt;
  }

  private isClosed(): boolean {
    return this.fields.status === 'CONCLUDED' || this.fields.status === 'DISMISSED';
  }
}
