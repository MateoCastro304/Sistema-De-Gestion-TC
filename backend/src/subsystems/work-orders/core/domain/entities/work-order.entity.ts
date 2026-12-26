import { WorkOrderStatusChange } from '../value-objects/work-order-status-change.vo';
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

export type NewWorkOrderProps = {
  quoteItemId: number;
  /** `YYYY-MM-DD`: la fecha de la orden de compra más el plazo del ítem, en días hábiles (RN38). */
  agreedDeliveryDate: string;
  /** El ítem, o alguno de sus componentes, tiene material cotizado (RN37). */
  hasMaterial: boolean;
  userId: number;
  at: Date;
};

/** Una orden nueva todavía no tiene número, y solo ella sabe quién la creó. */
type WorkOrderFields = Omit<WorkOrderSnapshot, 'id'> & { id: number | null; createdByUserId: number | null };

/**
 * Orden de trabajo: un ítem adjudicado que pasa a producción (RN33, RN37). Nace al registrarse la orden de compra,
 * sin número hasta que se guarda: el número es el id que le da la base y su código es `OT-0031` (D-113). La marca de
 * demorada la pone el control diario y no cambia el estado (RN38): consultar la orden no la calcula a partir de la
 * fecha.
 */
export class WorkOrder {
  private static readonly DAY_MS = 86_400_000;

  private constructor(private readonly fields: WorkOrderFields) {}

  /** Una orden nueva, con el estado inicial que le corresponde y la fecha de entrega pactada. */
  static create(props: NewWorkOrderProps): WorkOrder {
    return new WorkOrder({
      id: null,
      quoteItemId: props.quoteItemId,
      status: WorkOrderStatus.initial(props.hasMaterial).code,
      agreedDeliveryDate: props.agreedDeliveryDate,
      delayedAt: null,
      frozenAt: null,
      createdAt: props.at,
      createdByUserId: props.userId,
    });
  }

  /** Rehidrata desde la base, sin revalidar lo que ya está guardado. */
  static reconstruct(snapshot: WorkOrderSnapshot): WorkOrder {
    return new WorkOrder({ ...snapshot, createdByUserId: null });
  }

  /** El código que ve el usuario: `OT-` y el número con al menos cuatro dígitos (D-113). */
  static codeOf(id: number): string {
    return `OT-${String(id).padStart(4, '0')}`;
  }

  /** Copia de la orden ya guardada, con el número que le dio la base. */
  withId(id: number): WorkOrder {
    return new WorkOrder({ ...this.fields, id });
  }

  /** El cambio de estado con el que empieza su historial (RN49); lo hizo el usuario que registró la orden de compra. */
  initialChange(): WorkOrderStatusChange {
    const { createdByUserId, status, createdAt } = this.fields;
    if (createdByUserId === null) {
      throw new Error('Una orden de trabajo rehidratada no tiene el usuario que la creó');
    }
    return WorkOrderStatusChange.creation(status, createdByUserId, createdAt);
  }

  getId(): number | null {
    return this.fields.id;
  }

  getCode(): string | null {
    return this.fields.id === null ? null : WorkOrder.codeOf(this.fields.id);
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

  /**
   * Lo que hace el control diario (CU-29, RN38): la marca como demorada si está en un estado abierto, todavía no
   * tiene la marca y su entrega pactada es anterior a `today` (`YYYY-MM-DD`). No cambia el estado. Devuelve si la
   * marcó.
   */
  markDelayed(today: string, at: Date): boolean {
    if (this.isDelayed() || !this.getStatus().isOpen() || this.fields.agreedDeliveryDate >= today) {
      return false;
    }
    this.fields.delayedAt = at;
    return true;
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
