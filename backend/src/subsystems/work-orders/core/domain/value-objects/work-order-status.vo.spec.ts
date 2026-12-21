import { WorkOrderStatus } from './work-order-status.vo';

describe('WorkOrderStatus', () => {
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
