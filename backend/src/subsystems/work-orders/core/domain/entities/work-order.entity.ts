import { WorkOrderStatus, WorkOrderStatusCode } from '../value-objects/work-order-status.vo';

export type WorkOrderSnapshot = {
  id: number;
  quoteItemId: number;
  status: WorkOrderStatusCode;
  /** `YYYY-MM-DD`. */
  agreedDeliveryDate: string;
  /** Cuándo la marcó el control diario (CU-29); `null` si no está marcada. */
  delayedAt: Date | null;
  /** El primer cambio a `FINISHED` o `CANCELLED` del historial; `null` si no hay. */
  frozenAt: Date | null;
  createdAt: Date;
};

/**
 * Orden de trabajo: un ítem adjudicado que pasa a producción (RN33, RN37). La marca de demorada la pone el control
 * diario y no cambia el estado (RN38): consultar la orden no la calcula a partir de la fecha.
 */
export class WorkOrder {
  private static readonly DAY_MS = 86_400_000;

  private constructor(private readonly fields: WorkOrderSnapshot) {}

  static reconstruct(snapshot: WorkOrderSnapshot): WorkOrder {
    return new WorkOrder({ ...snapshot });
  }

  getId(): number {
    return this.fields.id;
  }

  getQuoteItemId(): number {
    return this.fields.quoteItemId;
  }

  getStatus(): WorkOrderStatus {
    return WorkOrderStatus.of(this.fields.status);
  }

  getAgreedDeliveryDate(): string {
    return this.fields.agreedDeliveryDate;
  }

  getDelayedAt(): Date | null {
    return this.fields.delayedAt;
  }

  getCreatedAt(): Date {
    return this.fields.createdAt;
  }

  /** Tiene la marca de demorada, en cualquier estado. */
  isDelayed(): boolean {
    return this.fields.delayedAt !== null;
  }

  /** Se muestra y se cuenta como demorada: con la marca y en un estado abierto. */
  countsAsDelayed(): boolean {
    return this.isDelayed() && this.getStatus().isOpen();
  }

  /** Cuándo se finalizó o canceló, según el historial; `null` si nunca pasó por ninguno de los dos. */
  getFrozenAt(): Date | null {
    return this.fields.frozenAt;
  }

  /**
   * Días corridos desde la entrega pactada; `0` sin la marca. En un estado abierto se cuentan hasta `today`
   * (`YYYY-MM-DD`); después quedan congelados en el día en que se finalizó o canceló, que `dateOf` resuelve en la
   * zona del negocio (D-8a).
   */
  delayDays(today: string, dateOf: (instant: Date) => string): number {
    if (!this.isDelayed()) {
      return 0;
    }
    const until = this.getStatus().isOpen() ? today : dateOf(this.freezingInstant());
    return (Date.parse(until) - Date.parse(this.fields.agreedDeliveryDate)) / WorkOrder.DAY_MS;
  }

  /** Una orden cerrada sin ese cambio en el historial tiene datos inconsistentes: se falla en lugar de inventar. */
  private freezingInstant(): Date {
    if (this.fields.frozenAt === null) {
      throw new Error(
        `La orden de trabajo ${this.fields.id} está cerrada y demorada, pero su historial no tiene cuándo se finalizó o canceló`,
      );
    }
    return this.fields.frozenAt;
  }
}
