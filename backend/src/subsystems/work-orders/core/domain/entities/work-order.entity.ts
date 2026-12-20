import { WorkOrderStatus, WorkOrderStatusCode } from '../value-objects/work-order-status.vo';

export type WorkOrderSnapshot = {
  id: number;
  quoteItemId: number;
  status: WorkOrderStatusCode;
  /** `YYYY-MM-DD`. */
  agreedDeliveryDate: string;
  /** Cuándo la marcó el control diario (CU-29); `null` si no está marcada. */
  delayedAt: Date | null;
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

  /**
   * Días corridos desde la entrega pactada hasta `today` (`YYYY-MM-DD`); `0` sin la marca. `null` si tiene la marca
   * y ya no está en un estado abierto: qué se informa en ese caso está pendiente de definición del Product Owner.
   */
  delayDays(today: string): number | null {
    if (!this.isDelayed()) {
      return 0;
    }
    if (!this.getStatus().isOpen()) {
      return null;
    }
    return (Date.parse(today) - Date.parse(this.fields.agreedDeliveryDate)) / WorkOrder.DAY_MS;
  }
}
