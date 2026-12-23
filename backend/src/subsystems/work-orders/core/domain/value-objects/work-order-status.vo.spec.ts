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

  describe('allCodes()', () => {
    it('lista los ocho estados de RN37 en el orden de avance del trabajo', () => {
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
  });
});
