import { AssigneeNotAvailable } from '../errors/assignee-not-available.error';
import { QuoteRequestClosed } from '../errors/quote-request-closed.error';
import { QuoteRequestNotDismissable } from '../errors/quote-request-not-dismissable.error';
import { RequesterInactive } from '../errors/requester-inactive.error';
import type { QuoteRequestDetails } from '../value-objects/quote-request-details.vo';
import { StatusChange } from '../value-objects/status-change.vo';
import type { QuotationStatus } from './quotation.entity';

/** Estados de la solicitud de cotización (RN45). */
export type QuoteRequestStatus = 'PENDING' | 'IN_QUOTATION' | 'CONCLUDED' | 'DISMISSED';

/** Estados de una cotización de los que no se sale (RN31). */
const FINAL_QUOTATION_STATUSES: QuotationStatus[] = ['EXPIRED', 'AWARDED', 'PARTIALLY_AWARDED'];
/** Estados de una cotización adjudicada, en todo o en parte. */
const AWARDED_QUOTATION_STATUSES: QuotationStatus[] = ['AWARDED', 'PARTIALLY_AWARDED'];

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

/** Lo que se pide para desestimar (CU-62). `today` es `YYYY-MM-DD` en la zona del negocio. */
export type Dismissal = {
  quotations: { id: number; sequence: number; status: QuotationStatus; expiresAt: string | null }[];
  today: string;
  reason: string;
  at: Date;
  userId: number;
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

  /**
   * Se crea una cotización: una solicitud pendiente pasa a estar en cotización (T2). Devuelve el cambio para el
   * historial, hecho por `userId` en `at`, o `null` si ya lo estaba.
   */
  openQuotation(at: Date, userId: number): StatusChange<QuoteRequestStatus> | null {
    this.assertOpen();
    if (this.fields.status !== 'PENDING') {
      return null;
    }
    this.fields = { ...this.fields, status: 'IN_QUOTATION' };
    return StatusChange.byUser<QuoteRequestStatus>('PENDING', 'IN_QUOTATION', at, userId);
  }

  /**
   * Se elimina una cotización. Recibe los estados de las que quedan: sin ninguna, una solicitud en cotización vuelve a
   * estar pendiente (T4), por `userId`; con alguna, evalúa su cierre (T5). Devuelve el cambio para el historial, o
   * `null` si sigue como estaba.
   */
  releaseQuotation(remaining: QuotationStatus[], at: Date, userId: number): StatusChange<QuoteRequestStatus> | null {
    if (remaining.length > 0) {
      return this.evaluateClosure(remaining, at);
    }
    if (this.fields.status !== 'IN_QUOTATION') {
      return null;
    }
    this.fields = { ...this.fields, status: 'PENDING' };
    return StatusChange.byUser<QuoteRequestStatus>('IN_QUOTATION', 'PENDING', at, userId);
  }

  /**
   * La solicitud terminó sin trabajo (T6 y T7, CU-62). Una cerrada no se desestima, y tampoco una con cotizaciones
   * adjudicadas o cotizadas vigentes (el día del vencimiento todavía lo están). Los borradores no lo impiden: los
   * elimina el caso de uso. Devuelve el cambio para el historial.
   */
  dismiss(dismissal: Dismissal): StatusChange<QuoteRequestStatus> {
    if (this.isClosed()) {
      throw new QuoteRequestClosed('DISMISSAL');
    }

    const blocking = dismissal.quotations.filter(
      ({ status, expiresAt }) =>
        AWARDED_QUOTATION_STATUSES.includes(status) ||
        (status === 'QUOTED' && (expiresAt === null || expiresAt >= dismissal.today)),
    );
    if (blocking.length > 0) {
      const code = `COT-${this.fields.number}`;
      throw new QuoteRequestNotDismissable(
        code,
        blocking.map(({ id, sequence, status, expiresAt }) => ({
          id,
          code: `${code}-${sequence}`,
          status,
          expiresAt,
        })),
      );
    }

    const from = this.fields.status;
    this.fields = { ...this.fields, status: 'DISMISSED' };
    return StatusChange.byUser<QuoteRequestStatus>(from, 'DISMISSED', dismissal.at, dismissal.userId, dismissal.reason);
  }

  /**
   * Evalúa su cierre cuando una cotización llega a un estado final (T5, RN45): una solicitud en cotización pasa a
   * concretada si todas sus cotizaciones están en un estado final y al menos una fue adjudicada. Recibe los estados de
   * todas sus cotizaciones y el instante en que cambió la que lo provoca (`causedAt`). Devuelve el cambio para el
   * historial, hecho por el sistema un milisegundo después, para que figure a continuación de su causa, o `null` si
   * sigue como estaba: le quedan borradores o cotizadas, vencieron todas sin adjudicarse (el EC decide si cotiza de
   * nuevo o la desestima), o no está en cotización (una desestimada no se reabre).
   */
  evaluateClosure(quotationStatuses: QuotationStatus[], causedAt: Date): StatusChange<QuoteRequestStatus> | null {
    const allFinal = quotationStatuses.every((status) => FINAL_QUOTATION_STATUSES.includes(status));
    const anyAwarded = quotationStatuses.some((status) => AWARDED_QUOTATION_STATUSES.includes(status));
    if (this.fields.status !== 'IN_QUOTATION' || !allFinal || !anyAwarded) {
      return null;
    }
    this.fields = { ...this.fields, status: 'CONCLUDED' };
    const at = new Date(causedAt.getTime() + 1);
    return StatusChange.bySystem<QuoteRequestStatus>('IN_QUOTATION', 'CONCLUDED', at);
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
