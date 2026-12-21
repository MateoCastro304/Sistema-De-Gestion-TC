/** Estados de una orden de trabajo (RN37), en el orden de avance del trabajo. */
export type WorkOrderStatusCode =
  | 'PENDING_MATERIAL_PURCHASE'
  | 'MATERIAL_ORDERED'
  | 'PENDING_CONSTRUCTION'
  | 'IN_CONSTRUCTION'
  | 'FINISHED'
  | 'DELIVERED'
  | 'INVOICED'
  | 'CANCELLED';

export class WorkOrderStatus {
  private static readonly ALL: readonly WorkOrderStatusCode[] = [
    'PENDING_MATERIAL_PURCHASE',
    'MATERIAL_ORDERED',
    'PENDING_CONSTRUCTION',
    'IN_CONSTRUCTION',
    'FINISHED',
    'DELIVERED',
    'INVOICED',
    'CANCELLED',
  ];

  /** Los estados en los que el trabajo todavía puede demorarse (RN38). */
  private static readonly OPEN: readonly WorkOrderStatusCode[] = [
    'PENDING_MATERIAL_PURCHASE',
    'MATERIAL_ORDERED',
    'PENDING_CONSTRUCTION',
    'IN_CONSTRUCTION',
  ];

  /** Al entrar en uno de estos, los días de atraso dejan de contar (D-8a). */
  private static readonly FREEZING: readonly WorkOrderStatusCode[] = ['FINISHED', 'CANCELLED'];

  /** Los que la consulta no muestra si no se filtra por ellos (CU-19). */
  private static readonly HIDDEN_BY_DEFAULT: readonly WorkOrderStatusCode[] = ['INVOICED', 'CANCELLED'];

  private constructor(readonly code: WorkOrderStatusCode) {}

  static of(code: WorkOrderStatusCode): WorkOrderStatus {
    return new WorkOrderStatus(code);
  }

  static allCodes(): WorkOrderStatusCode[] {
    return [...WorkOrderStatus.ALL];
  }

  static openCodes(): WorkOrderStatusCode[] {
    return [...WorkOrderStatus.OPEN];
  }

  static freezingCodes(): WorkOrderStatusCode[] {
    return [...WorkOrderStatus.FREEZING];
  }

  static visibleByDefaultCodes(): WorkOrderStatusCode[] {
    return WorkOrderStatus.ALL.filter((code) => !WorkOrderStatus.HIDDEN_BY_DEFAULT.includes(code));
  }

  isOpen(): boolean {
    return WorkOrderStatus.OPEN.includes(this.code);
  }

  isHiddenByDefault(): boolean {
    return WorkOrderStatus.HIDDEN_BY_DEFAULT.includes(this.code);
  }
}
