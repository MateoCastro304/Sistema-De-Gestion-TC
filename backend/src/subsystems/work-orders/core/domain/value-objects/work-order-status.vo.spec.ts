import { WorkOrderStatus } from './work-order-status.vo';

describe('WorkOrderStatus', () => {
  describe('initial()', () => {
    it('nace pendiente de compra de material si el ítem tiene material cotizado', () => {
      expect(WorkOrderStatus.initial(true).code).toBe('PENDING_MATERIAL_PURCHASE');
    });

    it('nace pendiente de construcción si el ítem no tiene material cotizado', () => {
      expect(WorkOrderStatus.initial(false).code).toBe('PENDING_CONSTRUCTION');
    });
  });

  it('entrega los ocho estados en el orden de avance del trabajo', () => {
    expect(WorkOrderStatus.allCodes()).toEqual([
      'PENDING_MATERIAL_PURCHASE',
      'MATERIAL_ORDERED',
      'PENDING_CONSTRUCTION',
      'IN_CONSTRUCTION',
      'FINISHED',
      'DELIVERED',
      'INVOICED',
      'CANCELLED',
    ]);
  });

  it('entrega los cuatro estados abiertos', () => {
    expect(WorkOrderStatus.openCodes()).toEqual([
      'PENDING_MATERIAL_PURCHASE',
      'MATERIAL_ORDERED',
      'PENDING_CONSTRUCTION',
      'IN_CONSTRUCTION',
    ]);
  });

  it('congela los días de atraso al finalizar o al cancelar', () => {
    expect(WorkOrderStatus.freezingCodes()).toEqual(['FINISHED', 'CANCELLED']);
  });

  it('entrega como visibles por defecto todos menos facturada y cancelada', () => {
    expect(WorkOrderStatus.visibleByDefaultCodes()).toEqual([
      'PENDING_MATERIAL_PURCHASE',
      'MATERIAL_ORDERED',
      'PENDING_CONSTRUCTION',
      'IN_CONSTRUCTION',
      'FINISHED',
      'DELIVERED',
    ]);
  });

  it('no deja que cambiar la lista entregada cambie la regla', () => {
    WorkOrderStatus.openCodes().length = 0;

    expect(WorkOrderStatus.of('IN_CONSTRUCTION').isOpen()).toBe(true);
  });
});
