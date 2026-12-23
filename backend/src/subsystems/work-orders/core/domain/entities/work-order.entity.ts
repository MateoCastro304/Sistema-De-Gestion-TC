import { WorkOrderStatus, WorkOrderStatusCode } from '../value-objects/work-order-status.vo';

/** El primer cambio de estado de una orden, el de su creación (RN49): sin estado de partida. */
export type WorkOrderInitialChange = {
  from: null;
  to: WorkOrderStatusCode;
  at: Date;
  userId: number;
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

/**
 * Orden de trabajo: un ítem adjudicado que pasa a producción (RN33, RN37). Nace al registrarse la orden de compra,
 * sin número hasta que se guarda: el número es el id que le da la base y su código es `OT-0031` (D-113).
 */
export class WorkOrder {
  private constructor(
    private readonly id: number | null,
    private readonly quoteItemId: number,
    private readonly status: WorkOrderStatus,
    private readonly agreedDeliveryDate: string,
    private readonly createdAt: Date,
    private readonly userId: number | null,
    private readonly delayedAt: Date | null = null,
  ) {}

  /** Una orden nueva, con el estado inicial que le corresponde y la fecha de entrega pactada. */
  static create(props: NewWorkOrderProps): WorkOrder {
    return new WorkOrder(
      null,
      props.quoteItemId,
      WorkOrderStatus.initial(props.hasMaterial),
      props.agreedDeliveryDate,
      new Date(props.at.getTime()),
      props.userId,
    );
  }

  /** Rehidrata desde la base, sin revalidar lo que ya está guardado. */
  static reconstruct(props: {
    id: number;
    quoteItemId: number;
    status: WorkOrderStatusCode;
    agreedDeliveryDate: string;
    createdAt: Date;
    /** Cuándo se la marcó como demorada; `null` si no lo está. */
    delayedAt?: Date | null;
  }): WorkOrder {
    return new WorkOrder(
      props.id,
      props.quoteItemId,
      WorkOrderStatus.of(props.status),
      props.agreedDeliveryDate,
      new Date(props.createdAt.getTime()),
      null,
      props.delayedAt ? new Date(props.delayedAt.getTime()) : null,
    );
  }

  /** El código que ve el usuario: `OT-` y el número con al menos cuatro dígitos (D-113). */
  static codeOf(id: number): string {
    return `OT-${String(id).padStart(4, '0')}`;
  }

  /** Copia de la orden ya guardada, con el número que le dio la base. */
  withId(id: number): WorkOrder {
    return new WorkOrder(
      id,
      this.quoteItemId,
      this.status,
      this.agreedDeliveryDate,
      this.createdAt,
      this.userId,
      this.delayedAt,
    );
  }

  /** El cambio de estado con el que empieza su historial (RN49); lo hizo el usuario que registró la orden de compra. */
  initialChange(): WorkOrderInitialChange {
    if (this.userId === null) {
      throw new Error('Una orden de trabajo rehidratada no tiene el usuario que la creó');
    }
    return { from: null, to: this.status.code, at: new Date(this.createdAt.getTime()), userId: this.userId };
  }

  getId(): number | null {
    return this.id;
  }

  getCode(): string | null {
    return this.id === null ? null : WorkOrder.codeOf(this.id);
  }

  getQuoteItemId(): number {
    return this.quoteItemId;
  }

  getStatus(): WorkOrderStatus {
    return this.status;
  }

  getAgreedDeliveryDate(): string {
    return this.agreedDeliveryDate;
  }

  /** Demorada es ortogonal al estado: una orden en cualquier estado puede estarlo. */
  isDelayed(): boolean {
    return this.delayedAt !== null;
  }

  getCreatedAt(): Date {
    return new Date(this.createdAt.getTime());
  }
}
