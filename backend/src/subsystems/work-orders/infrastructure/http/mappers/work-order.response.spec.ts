import type { WorkOrderDetail } from '../../../core/application/use-cases/get-work-order-detail.use-case';
import type { WorkOrderListResult } from '../../../core/application/use-cases/list-work-orders.use-case';
import { WorkOrderResponse } from './work-order.response';

const ITEM = {
  description: 'Reductor de velocidad',
  quantity: 3,
  quotation: { id: 35, code: 'COT-124-1', itemId: 61, itemPosition: 1 },
  factory: { id: '1', legalName: 'EDASA', code: 'EDA' },
  manager: { factoryId: '1', id: '1', firstName: 'Laura', lastName: 'Gómez' },
  part: { id: 20, drawingNumber: 'RED-100', revision: 'A', variant: null, internalCode: null, name: 'Reductor' },
};

const LIST_ITEM = {
  ...ITEM,
  id: 53,
  status: 'PENDING_MATERIAL_PURCHASE' as const,
  delayed: false,
  delayedAt: null,
  delayDays: 0,
  agreedDeliveryDate: '2026-12-28',
  createdAt: new Date('2026-12-14T13:20:00.000Z'),
};

const SUMMARY = { pendingMaterialPurchase: 1, pendingConstruction: 0, inConstruction: 2, delayed: 1 };

const DETAIL: WorkOrderDetail = {
  ...LIST_ITEM,
  itemType: 'ASSEMBLY',
  componentCount: 2,
  deliveryDays: 10,
  plannedSteps: [],
  documents: [],
  cancellationReason: null,
  history: [
    {
      at: new Date('2026-12-14T13:20:00.000Z'),
      from: null,
      to: 'PENDING_MATERIAL_PURCHASE',
      actor: 'USER',
      user: { id: 2, firstName: 'Mónica', lastName: 'Ríos' },
      reason: null,
    },
  ],
};

const ITEM_KEYS = [
  'agreedDeliveryDate',
  'code',
  'createdAt',
  'delayDays',
  'delayed',
  'delayedAt',
  'description',
  'factory',
  'id',
  'manager',
  'part',
  'quantity',
  'quotation',
  'status',
];

describe('WorkOrderResponse', () => {
  it('informa el número de OT a partir del id', () => {
    const items = [{ ...LIST_ITEM, id: 31 }];

    const body = WorkOrderResponse.list({ items, total: 1, page: 1, limit: 20, summary: SUMMARY });

    expect(body.items[0].code).toBe('OT-0031');
  });

  it('el listado lleva exactamente los campos del contrato', () => {
    const result: WorkOrderListResult = { items: [LIST_ITEM], total: 1, page: 1, limit: 20, summary: SUMMARY };

    const body = WorkOrderResponse.list(result);

    expect(Object.keys(body).sort()).toEqual(['items', 'limit', 'page', 'summary', 'total']);
    expect(Object.keys(body.items[0]).sort()).toEqual(ITEM_KEYS);
    expect(body.items[0].code).toBe('OT-0053');
    expect(body.summary).toEqual(SUMMARY);
  });

  it('el detalle suma al recurso los campos propios del contrato, sin importes', () => {
    const body = WorkOrderResponse.detail(DETAIL);

    expect(Object.keys(body).sort()).toEqual(
      [
        ...ITEM_KEYS,
        'cancellationReason',
        'componentCount',
        'deliveryDays',
        'documents',
        'history',
        'itemType',
        'plannedSteps',
      ].sort(),
    );
    expect(Object.keys(body.history[0]).sort()).toEqual(['actor', 'at', 'from', 'reason', 'to', 'user']);
  });

  it('no deja pasar un campo que el contrato no define', () => {
    const body = WorkOrderResponse.detail({ ...DETAIL, price: 100, itemId: 61 } as unknown as WorkOrderDetail);

    expect(body).not.toHaveProperty('price');
    expect(body).not.toHaveProperty('itemId');
  });
});
