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

  private constructor(readonly code: WorkOrderStatusCode) {}

  static of(code: WorkOrderStatusCode): WorkOrderStatus {
    return new WorkOrderStatus(code);
  }

  static allCodes(): WorkOrderStatusCode[] {
    return [...WorkOrderStatus.ALL];
  }

  /**
   * El estado en el que nace una orden (RN37, O1, O1b): pendiente de compra de material si el ítem, o alguno de sus
   * componentes, tiene material cotizado; si no, pendiente de construcción.
   */
  static initial(hasMaterial: boolean): WorkOrderStatus {
    return new WorkOrderStatus(hasMaterial ? 'PENDING_MATERIAL_PURCHASE' : 'PENDING_CONSTRUCTION');
  }
}
