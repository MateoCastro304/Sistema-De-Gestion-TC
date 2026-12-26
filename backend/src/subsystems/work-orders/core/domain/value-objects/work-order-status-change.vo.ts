import type { WorkOrderStatusCode } from './work-order-status.vo';

export type WorkOrderStatusChangeSnapshot = {
  at: Date;
  /** `null` en la creación. */
  from: WorkOrderStatusCode | null;
  to: WorkOrderStatusCode;
  /** `null` si el cambio lo hizo el sistema. */
  userId: number | null;
  reason: string | null;
};

/** Un cambio de estado del historial de una orden de trabajo (RN49). No se modifica. */
export class WorkOrderStatusChange {
  private constructor(private readonly fields: WorkOrderStatusChangeSnapshot) {}

  /** El primero de una orden: el de su creación, sin estado de partida. */
  static creation(to: WorkOrderStatusCode, userId: number, at: Date): WorkOrderStatusChange {
    return new WorkOrderStatusChange({ at, from: null, to, userId, reason: null });
  }

  static reconstruct(snapshot: WorkOrderStatusChangeSnapshot): WorkOrderStatusChange {
    return new WorkOrderStatusChange({ ...snapshot });
  }

  getAt(): Date {
    return this.fields.at;
  }

  getFrom(): WorkOrderStatusCode | null {
    return this.fields.from;
  }

  getTo(): WorkOrderStatusCode {
    return this.fields.to;
  }

  getUserId(): number | null {
    return this.fields.userId;
  }

  getReason(): string | null {
    return this.fields.reason;
  }

  actor(): 'USER' | 'SYSTEM' {
    return this.fields.userId === null ? 'SYSTEM' : 'USER';
  }
}
